-- Rollback for the pilot cutover (migrations 20261128000000 .. 20261128000400).
-- NOT a migration: run it by hand in the SQL Editor only while undoing a cutover (docs/CUTOVER.md).
--
-- It returns the schema to what the Express API expects. What it cannot undo:
--   * Amounts with 3 decimals (e.g. 1.234 JOD) don't fit in cents. The script stops if any exist:
--     restore the pre-cutover backup instead.
--   * Bills posted after the cutover keep their redacted photo in 'bill-photos'; the old stack
--     shows them without a photo. Storage objects are never deleted here.
--   * The enum values 'withdrawn' and 'removed' stay in their types (Postgres can't drop them);
--     rows using them are mapped to values the old stack understands.

begin;

do $$
begin
  if exists (select 1 from public.bills where amount_fils % 10 <> 0) then
    raise exception 'Some amounts use 3 decimals and cannot go back to cents. Restore the pre-cutover backup instead.';
  end if;
end;
$$;

-- Functions from 20261128000400
drop function if exists public.admin_owners();
drop function if exists public.admin_stats();
drop function if exists public.admin_resolve_report(uuid, text);
drop function if exists public.admin_reports(text);
drop function if exists public.admin_bills();
drop function if exists public.submit_report(uuid, text, text, text, text);
drop function if exists public.set_bill_status(uuid, text);
drop function if exists public.update_bill(uuid, jsonb);
drop function if exists public.create_bill(jsonb);
drop function if exists public.my_bills();
drop function if exists public.get_bill(uuid);
drop function if exists public._mask_email(text);
drop function if exists public._check_photo(uuid, text);
drop function if exists public._clean_bill_input(jsonb);
drop function if exists public._bill_owner_json(public.bills);
drop function if exists public._require_admin();
drop function if exists public._require_user();

-- Access rules from 20261128000300
drop policy if exists "bill-photos: owner deletes unused" on storage.objects;
drop policy if exists "bill-photos: owner uploads to own folder" on storage.objects;
drop policy if exists "bill-photos: read published, own or admin" on storage.objects;
drop function if exists public.photo_in_use(text);
drop function if exists public.photo_is_visible(text);
drop policy if exists "notifications: mark own read" on public.notifications;
drop view if exists public.public_bills;
drop policy if exists "bills: owner or admin reads" on public.bills;
drop policy if exists "profiles: update own" on public.profiles;
drop function if exists public.is_admin();

create policy "bills: read open or own"
  on public.bills for select to authenticated
  using (status = 'open' or requester_id = (select auth.uid()));
create policy "bills: anyone reads open"
  on public.bills for select to anon
  using (status = 'open');
create policy "swipes: read own"
  on public.swipes for select to authenticated
  using (payer_id = (select auth.uid()));
create policy "payments: read as payer or bill owner"
  on public.payments for select to authenticated
  using (
    payer_id = (select auth.uid())
    or exists (select 1 from public.bills b where b.id = bill_id and b.requester_id = (select auth.uid()))
  );

-- Supabase's default table grants (RLS policies above still apply)
grant all on public.profiles, public.bills, public.reports, public.notifications, public.swipes, public.payments
  to anon, authenticated;

-- Statuses and notifications the old stack understands
update public.bills set status = 'pending_review' where status = 'draft';
update public.bills set status = 'expired' where status = 'withdrawn';
update public.notifications set kind = 'rejected' where kind = 'removed';

-- Columns and checks from 20261128000200
drop index if exists public.bills_requester_created_idx;
alter table public.profiles
  drop constraint if exists profiles_city_length,
  drop constraint if exists profiles_display_name_length;
alter table public.bills
  drop constraint if exists bills_story_no_numbers,
  drop constraint if exists bills_bio_no_numbers,
  drop constraint if exists bills_photo_path_check,
  drop constraint if exists bills_photo_path_unique,
  drop column if exists published_at,
  drop column if exists photo_path;
drop function if exists public.has_long_number(text);
alter table public.bills rename column legacy_proof_path to proof_path;
alter table public.bills rename column legacy_proof_kind to proof_kind;

-- Money from 20261128000000
alter table public.bills add column amount_cents integer;
update public.bills set amount_cents = amount_fils / 10;
alter table public.bills
  alter column amount_cents set not null,
  add constraint bills_amount_cents_check check (amount_cents > 0),
  drop constraint if exists bills_currency_jod,
  drop constraint if exists bills_amount_fils_check,
  drop column amount_fils,
  alter column currency set default 'USD';

-- Keep the Supabase CLI's migration history in step, when it exists
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    execute $sql$delete from supabase_migrations.schema_migrations where version >= '20261128000000' and version <= '20261128000400'$sql$;
  end if;
end;
$$;

commit;
