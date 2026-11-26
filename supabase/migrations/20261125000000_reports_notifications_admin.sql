-- Features from the Figma design:
--   * Visitors browse open bills without an account.
--   * Anyone can report a bill as paid, partly paid, or wrong. Reports are unverified claims:
--     a "paid" or "false" report moves the bill to the end of the deck until an admin reviews it.
--   * Bill owners get notifications (partial-payment reports, review decisions).
--   * Admins review new bills and reports.

-- ---------------------------------------------------------------------------
-- Admin role
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column is_admin boolean not null default false;

-- ---------------------------------------------------------------------------
-- Bills: remember whether the proof is an image or a PDF, so the UI can show it
-- ---------------------------------------------------------------------------
alter table public.bills
  add column proof_kind text check (proof_kind in ('image', 'pdf'));

-- ---------------------------------------------------------------------------
-- Reports: anonymous claims. Replaces the earlier draft table, which required a signed-in
-- reporter and free text. That table was never used by the API, so nothing is migrated.
-- ---------------------------------------------------------------------------
drop table public.reports;

create type public.report_type as enum ('paid', 'partial', 'false');
create type public.report_resolution as enum ('restored', 'upheld', 'dismissed');

create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  bill_id      uuid not null references public.bills (id) on delete cascade,
  type         public.report_type not null,
  note         text check (char_length(note) <= 300),
  -- Hashes used only for duplicate prevention and rate limiting. Never shown to anyone.
  reporter_key text not null,
  ip_key       text not null,
  resolved     boolean not null default false,
  resolution   public.report_resolution,
  created_at   timestamptz not null default now(),
  unique (bill_id, type, reporter_key)
);

create index reports_bill_idx on public.reports (bill_id);
create index reports_reporter_created_idx on public.reports (reporter_key, created_at desc);
create index reports_ip_created_idx on public.reports (ip_key, created_at desc);

alter table public.reports enable row level security;
-- No client policies: reports are read and written through the API only.

-- ---------------------------------------------------------------------------
-- Notifications for bill owners
-- ---------------------------------------------------------------------------
create type public.notification_kind as enum ('partial', 'false', 'approved', 'rejected');

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  bill_id    uuid not null references public.bills (id) on delete cascade,
  kind       public.notification_kind not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications: read own"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Open bills are public: visitors browse without signing in
-- ---------------------------------------------------------------------------
create policy "bills: anyone reads open"
  on public.bills for select to anon
  using (status = 'open');

-- The old per-user feed is replaced by the public feed in the API.
drop function public.get_bill_feed(uuid, int);
