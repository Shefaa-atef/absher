-- Read-only inventory before the pilot cutover (docs/CUTOVER.md, step 2).
-- Run in the SQL Editor on PRODUCTION and on the staging copy; save the output with the backup.
-- Nothing here changes data.

-- 1. Bills by status and currency. Migration 20261128000000 stops if any currency is not JOD.
select status, currency, count(*) as bills, sum(amount_cents) as total_cents
from public.bills
group by status, currency
order by status, currency;

-- 2. Amounts above 5,000 JOD (the migration stops on these too)
select id, amount_cents, currency, status from public.bills where amount_cents > 500000;

-- 3. Original photos: how many bills point at one, and whether each is an image or a PDF.
--    All of them are hidden by the cutover until owners add a covered photo.
select status, proof_kind, count(*) as bills
from public.bills
where proof_path is not null
group by status, proof_kind;

-- 4. Objects in the originals bucket (compare with 3; extra files are orphans)
select count(*) as objects, pg_size_pretty(sum((metadata ->> 'size')::bigint)) as size
from storage.objects
where bucket_id = 'bill-proofs';

-- 5. Retired tables: anything here is kept but no longer used by the app
select 'swipes' as table_name, count(*) from public.swipes
union all
select 'payments', count(*) from public.payments;

-- 6. Reports and notifications that carry over
select type, resolved, resolution, count(*) from public.reports group by type, resolved, resolution order by 1, 2, 3;
select kind, read, count(*) from public.notifications group by kind, read order by 1, 2;

-- 7. Admin accounts (they keep is_admin)
select p.id, u.email, p.created_at
from public.profiles p join auth.users u on u.id = p.id
where p.is_admin;

-- 8. Policies and grants as they are now, to compare after the cutover
select schemaname, tablename, policyname, roles, cmd from pg_policies where schemaname in ('public', 'storage') order by 1, 2, 3;
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
group by table_name, grantee
order by 1, 2;
