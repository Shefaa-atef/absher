-- Initial schema (draft).
-- Money is stored as integer cents. Every table has Row Level Security ON.
-- The Express API uses the service-role key (which bypasses RLS) for all writes;
-- the read-only policies below are a second line of defence if a client ever queries directly.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.bill_status as enum (
  'draft', 'pending_review', 'open', 'funded', 'paid', 'rejected', 'expired'
);

create type public.bill_category as enum (
  'electricity', 'water', 'gas', 'internet', 'phone', 'rent', 'medical', 'education', 'other'
);

create type public.swipe_direction as enum ('pass', 'pay');

create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  city         text,
  bio          text check (char_length(bio) <= 500),
  is_verified  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Bills: posted by a requester
-- ---------------------------------------------------------------------------
create table public.bills (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles (id) on delete cascade,
  biller_name   text not null,
  category      public.bill_category not null default 'other',
  amount_cents  integer not null check (amount_cents > 0),
  currency      char(3) not null default 'USD',
  due_date      date,
  story         text check (char_length(story) <= 1000),
  proof_path    text, -- object path in the private 'bill-proofs' storage bucket
  status        public.bill_status not null default 'pending_review',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index bills_status_created_idx on public.bills (status, created_at desc);
create index bills_requester_idx on public.bills (requester_id);

create trigger bills_set_updated_at
  before update on public.bills
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Swipes: one per payer per bill
-- ---------------------------------------------------------------------------
create table public.swipes (
  id         uuid primary key default gen_random_uuid(),
  payer_id   uuid not null references public.profiles (id) on delete cascade,
  bill_id    uuid not null references public.bills (id) on delete cascade,
  direction  public.swipe_direction not null,
  created_at timestamptz not null default now(),
  unique (payer_id, bill_id)
);

create index swipes_bill_idx on public.swipes (bill_id);

-- ---------------------------------------------------------------------------
-- Payments: several per bill are allowed (in case partial funding is chosen)
-- ---------------------------------------------------------------------------
create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  bill_id      uuid not null references public.bills (id) on delete restrict,
  payer_id     uuid not null references public.profiles (id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  currency     char(3) not null,
  status       public.payment_status not null default 'pending',
  provider     text, -- payment provider name (not chosen yet)
  provider_ref text, -- the payment's id on the provider's side
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index payments_bill_idx on public.payments (bill_id);
create index payments_payer_idx on public.payments (payer_id);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Reports: users flag a suspicious bill
-- ---------------------------------------------------------------------------
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  bill_id     uuid not null references public.bills (id) on delete cascade,
  reason      text not null check (char_length(reason) <= 500),
  created_at  timestamptz not null default now(),
  unique (reporter_id, bill_id)
);

-- ---------------------------------------------------------------------------
-- Swipe deck: open bills the user hasn't swiped and didn't post
-- ---------------------------------------------------------------------------
create or replace function public.get_bill_feed(p_user_id uuid, p_limit int default 20)
returns setof public.bills
language sql
stable
set search_path = ''
as $$
  select b.*
  from public.bills b
  where b.status = 'open'
    and b.requester_id <> p_user_id
    and not exists (
      select 1 from public.swipes s
      where s.bill_id = b.id and s.payer_id = p_user_id
    )
  order by b.created_at desc -- TODO: better ranking (due soon, location, category)
  limit p_limit;
$$;

-- Only the API (service role) calls this
revoke execute on function public.get_bill_feed(uuid, int) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security: read-only for signed-in users, all writes go through the API
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.bills    enable row level security;
alter table public.swipes   enable row level security;
alter table public.payments enable row level security;
alter table public.reports  enable row level security;

create policy "profiles: read own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "bills: read open or own"
  on public.bills for select to authenticated
  using (status = 'open' or requester_id = (select auth.uid()));

create policy "swipes: read own"
  on public.swipes for select to authenticated
  using (payer_id = (select auth.uid()));

create policy "payments: read as payer or bill owner"
  on public.payments for select to authenticated
  using (
    payer_id = (select auth.uid())
    or exists (
      select 1 from public.bills b
      where b.id = bill_id and b.requester_id = (select auth.uid())
    )
  );

-- reports: no client access at all (moderators use the API / dashboard)

-- ---------------------------------------------------------------------------
-- Storage: private bucket for bill proofs (uploads use one-time signed URLs from the API)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('bill-proofs', 'bill-proofs', false)
on conflict (id) do nothing;
