-- Pilot cutover 4/5: who can read and write what, now that the browser talks to Supabase directly.
--
-- RLS decides which ROWS a role sees; column grants decide which COLUMNS. Every table starts from
-- "no access" for anon and authenticated, then gets back only what the pilot needs:
--
--   anon (visitors)      -> public_bills view only: publishable fields of open bills
--   authenticated        -> own profile (edit name/city/bio only), own bills (read only),
--                           own notifications (mark read only); admins read all bills
--   everything else      -> security-definer functions in the next migration, which check the
--                           caller, role, input and ownership themselves
--
-- Nobody can set is_admin, status, requester_id, photo_path or report fields directly.

-- ---------------------------------------------------------------------------
-- Start from nothing (Supabase grants everything on public tables by default)
-- ---------------------------------------------------------------------------
revoke all on public.profiles      from anon, authenticated;
revoke all on public.bills         from anon, authenticated;
revoke all on public.reports       from anon, authenticated;
revoke all on public.notifications from anon, authenticated;
revoke all on public.swipes        from anon, authenticated; -- retired: swipes stay on the device
revoke all on public.payments      from anon, authenticated; -- retired: payment happens at the biller

-- Used by check constraints. Writes go through security-definer functions (run as the owner) or
-- the service role (maintenance scripts), so those are the only callers that need it.
revoke execute on function public.has_long_number(text) from public, anon, authenticated;
grant execute on function public.has_long_number(text) to service_role;

drop policy if exists "bills: read open or own" on public.bills;
drop policy if exists "bills: anyone reads open" on public.bills;
drop policy if exists "swipes: read own" on public.swipes;
drop policy if exists "payments: read as payer or bill owner" on public.payments;
-- Policies present in the hosted pilot before the cutover.
drop policy if exists "bills: insert own" on public.bills;
drop policy if exists "bills: update own" on public.bills;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
drop policy if exists "swipes: update own" on public.swipes;
drop policy if exists "swipes: upsert own" on public.swipes;
drop policy if exists "notifications: update own" on public.notifications;
drop policy if exists "bill-proofs: read own folder" on storage.objects;
drop policy if exists "bill-proofs: upload own folder" on storage.objects;


-- ---------------------------------------------------------------------------
-- Admin check. Reads the database, never a flag sent by the client.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Profiles: read own; change only name, avatar, city and bio
-- ---------------------------------------------------------------------------
grant select (id, display_name, avatar_url, city, bio, is_verified, is_admin, created_at, updated_at)
  on public.profiles to authenticated;
grant update (display_name, avatar_url, city, bio) on public.profiles to authenticated;

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Bills: owners and admins read rows; nobody writes directly. legacy_proof_* is never granted.
-- ---------------------------------------------------------------------------
grant select (
  id, requester_id, category, biller_name, reference, bio, story, amount_fils, currency,
  due_date, photo_path, status, published_at, created_at, updated_at
) on public.bills to authenticated;

create policy "bills: owner or admin reads"
  on public.bills for select to authenticated
  using (requester_id = (select auth.uid()) or (select public.is_admin()));

-- The public projection: open bills only, publishable fields only, no owner id.
-- Deliberately NOT security_invoker: it reads bills and reports as its owner, so visitors need
-- no access to either table. security_barrier keeps visitor filters from running before ours.
create view public.public_bills
with (security_barrier = true)
as
select
  b.id,
  b.category,
  b.biller_name,
  b.reference,
  b.bio,
  b.story,
  b.amount_fils,
  b.currency,
  b.due_date,
  b.photo_path,
  b.status,
  b.published_at,
  b.created_at,
  b.updated_at,
  -- "paid" and "wrong information" claims move a bill to the end of the deck until an admin
  -- restores it or dismisses the report. Claims are never proof, so the bill is not hidden.
  exists (
    select 1 from public.reports r
    where r.bill_id = b.id
      and r.type in ('paid', 'false')
      and (r.resolution is null or r.resolution = 'upheld')
  ) as low_priority,
  coalesce(b.requester_id = (select auth.uid()), false) as is_mine
from public.bills b
where b.status = 'open';

revoke all on public.public_bills from anon, authenticated;
grant select on public.public_bills to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Notifications: read own (policy from 20261125000000) and mark them read
-- ---------------------------------------------------------------------------
grant select (id, user_id, bill_id, kind, read, created_at) on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

create policy "notifications: mark own read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Reports: no client access at all. Visitors report through the report-bill Edge Function;
-- owners and admins read them through the functions in the next migration.

-- ---------------------------------------------------------------------------
-- Storage: 'bill-photos' holds redacted JPEGs only. 'bill-proofs' (originals) gets no policies,
-- so only the service role can reach it.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bill-photos', 'bill-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A photo is visible when its bill is open, to the bill's owner, and to admins.
create or replace function public.photo_is_visible(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.bills b
    where b.photo_path = p_name
      and (b.status = 'open' or b.requester_id = (select auth.uid()))
  ) or (select public.is_admin());
$$;

create or replace function public.photo_in_use(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.bills b where b.photo_path = p_name);
$$;

revoke execute on function public.photo_is_visible(text) from public;
revoke execute on function public.photo_in_use(text) from public;
grant execute on function public.photo_is_visible(text) to anon, authenticated, service_role;
grant execute on function public.photo_in_use(text) to authenticated, service_role;

-- Storage records who uploaded each object in owner_id; that, not the file name, proves ownership.
create policy "bill-photos: read published, own or admin"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'bill-photos'
    and (
      owner_id = (select auth.uid())::text
      or public.photo_is_visible(name)
    )
  );

-- Uploads are "<random uuid>.jpg" at the bucket root. Size and type are enforced by the bucket.
create policy "bill-photos: signed-in users upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'bill-photos'
    and name ~ '^[0-9a-f-]{36}\.jpg$'
  );

-- Owners can delete their own photos once no bill uses them (after a replacement or a failed post).
create policy "bill-photos: owner deletes unused"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'bill-photos'
    and owner_id = (select auth.uid())::text
    and not public.photo_in_use(name)
  );
