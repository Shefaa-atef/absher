# Supabase

Both editions (demo and publish) use the same Supabase database.

```
migrations/   schema changes, applied in order (YYYYMMDDHHMMSS_name.sql)
seed.sql      dev-only sample data
```

## Tables

| Table | What it holds |
|---|---|
| `profiles` | One row per user, created automatically on sign-up |
| `bills` | Bills posted by requesters: biller, public reference and bio, amount, proof, status |
| `swipes` | One `pass` / `pay` per user per bill, so the deck never repeats a card |
| `payments` | Money sent toward a bill (several per bill allowed) |
| `reports` | Users flagging suspicious bills |

Plus a private Storage bucket `bill-proofs` and the `get_bill_feed()` function the swipe deck uses.

## Applying the schema

**Quickest (no tools):** open the Supabase dashboard, go to SQL Editor, and run every migration
in timestamp order, starting with `migrations/20261121000000_initial_schema.sql`.

**With the Supabase CLI** (better once the schema starts changing). Run these from the repo root:

```powershell
npx supabase init
```

```powershell
npx supabase link --project-ref YOUR-PROJECT-REF
```

```powershell
npx supabase db push
```

`init` only adds `config.toml` next to this README; the existing `migrations/` folder is kept.

## Keys

- **anon key** goes in `frontend/.env.local` (safe to expose, used for auth only)
- **service-role key** goes in `backend/.env` only. It bypasses RLS, so never expose it.
