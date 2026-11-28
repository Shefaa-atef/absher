# Supabase

The publish edition talks to Supabase directly: database, auth, storage and one Edge Function. The
demo edition runs on in-browser sample data and doesn't need any of this
(see `docs/ARCHITECTURE.md`, "Data modes").

```
migrations/   schema changes, applied in order (YYYYMMDDHHMMSS_name.sql)
functions/    Edge Functions: report-bill, plus _shared/ helpers
tests/        npm test and npm run test:db (run from the repo root)
rollback/     hand-run SQL that undoes the pilot cutover (not a migration)
cutover/      read-only inventory queries for the cutover
scripts/      maintainer tools that need the service-role key
seed.sql      dev-only sample data
```

Moving an existing project from the Express API to this setup is a one-time switch with a
rollback plan: follow [docs/CUTOVER.md](../docs/CUTOVER.md).

## Tables

| Table | What it holds | Browser access |
|---|---|---|
| `profiles` | One row per user, created on sign-up; `is_admin` marks admins | Read own; edit name, city, bio |
| `bills` | Owner, biller, public reference and bio, amount in fils, covered photo path, status | Owners read their own, admins read all; writes through functions only |
| `reports` | Anonymous claims (paid, partly paid, wrong) with salted hashes for limits | None; owners and admins read through functions |
| `notifications` | Messages to owners: reports and the team's decisions | Read own; mark read |
| `swipes`, `payments` | Retired. Kept with their data until archived | None |

Plus the `public_bills` view (open bills, publishable fields, no owner id) for visitors.

Storage buckets:

- `bill-photos` (private, JPEG only, 1 MB): covered photos. Visitors can sign links for open bills,
  owners for their own uploads, admins for all.
- `bill-proofs` (private, no policies): original photos from before the pilot. Only the service role
  can reach it; the cutover moves them under `quarantine/`.

## Applying the schema

**Quickest (no tools):** open the Supabase dashboard, go to SQL Editor, and run every migration
in timestamp order, one file at a time, starting with `migrations/20261121000000_initial_schema.sql`.

**With the Supabase CLI** (run from the repo root):

```powershell
npx supabase link --project-ref YOUR-PROJECT-REF
```

```powershell
npx supabase db push
```

## The report-bill function

```powershell
npx supabase secrets set REPORT_HASH_SALT=<32+ random characters, keep it stable>
```

```powershell
npx supabase functions deploy report-bill --no-verify-jwt
```

`--no-verify-jwt` is needed because visitors report without an account; the function has its own
input checks, and the database deduplicates and rate limits. Optional secret: `ALLOWED_ORIGINS`
(comma-separated site origins for CORS).

## Making an admin

There is no public admin sign-up. Sign in once with the account, then in the SQL Editor:

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

## Keys

- **anon / publishable key**: `frontend/.env.local`. Safe to expose; RLS decides what it can do.
- **service-role / secret key**: never in the frontend. The Edge Function gets it from the platform;
  maintainers put it in `supabase/.env.maintenance` (git-ignored) for `scripts/photo-maintenance.mjs`.

## Maintenance

```powershell
node --env-file=supabase/.env.maintenance supabase/scripts/photo-maintenance.mjs orphans
```

Tasks: `orphans` (unused uploads older than a day), `retention` (photos of bills paid or withdrawn
30+ days ago, removed 90+ days ago), `quarantine-legacy` (move originals). Each is a dry run until
you add `--apply`.
