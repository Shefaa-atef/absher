# Architecture

```
 Browser (React / Vite), public anon key only
   |-- Supabase Auth ............................. email sign-in for bill owners and admins
   |-- PostgREST
   |     public_bills view ....................... visitors: open bills, publishable fields only
   |     tables under RLS + column grants ........ owners: own profile, bills, notifications
   |     database functions (security definer) ... every write and every admin read
   |-- Storage: bill-photos (private) ............ covered JPEGs, short-lived signed links
   '-- Edge Function: report-bill ................ anonymous reports -> submit_report (service role)
```

There is no application server. The old Express API in `backend/` stays in the repo only until the
cutover is complete (see [CUTOVER.md](CUTOVER.md)); nothing in the frontend calls it.

## Rules

- **The browser only ever has the public anon / publishable key.** Service-role keys live in the
  Edge Function's environment and in the maintainer's `supabase/.env.maintenance`, nowhere else.
- **Access is decided in the database.** RLS picks rows, column grants pick columns, and the
  functions in `supabase/migrations/20261128000400_pilot_functions.sql` check the caller, admin
  role (from `profiles.is_admin`, never from the request), ownership, allowed status changes and
  input themselves.
- **Originals never leave the browser.** The owner covers personal details, the photo is
  re-encoded, and only that copy is uploaded (see "Photos" below).
- **Reports are claims.** They reorder the deck and notify owners; they never change an amount,
  mark a bill paid or hide it. Only owners and admins do that.
- **The app name is never hardcoded.** Read it from `frontend/src/config/app.config.js`.

## Data modes

The frontend reads and writes through one interface, `frontend/src/data/index.js`, with two
implementations that follow the same rules:

| `VITE_DATA_SOURCE` | Used by | What it does |
|---|---|---|
| `local` | `.env.demo` (`npm run dev`, `build:demo`) | Runs in the browser with sample bills in localStorage. No keys needed. Sign-in is instant. |
| `remote` | `.env.publish` (`npm run dev:publish`, `build:publish`) | Supabase, as above. |

Saved bills, swipes and the anonymous reporter id are kept on the visitor's device in both modes
(`data/device.js`). Error codes are shared too (`data/errors.js`): the database raises
`bill.invalid.amount` and the page shows it in Arabic or English.

## How each operation reaches the database

| Who | Operation | Route |
|---|---|---|
| anyone | Discover feed, saved bills | `select` on `public_bills` |
| anyone | One bill | `rpc get_bill` (full view for its owner and admins) |
| anyone | Report a bill | Edge Function `report-bill` → `submit_report` |
| anyone | Bill photo | `storage.createSignedUrls` (10 minutes; policy allows open bills, own uploads, admins) |
| owner | Profile | `select` / `update` on `profiles` (name, city, bio only) |
| owner | My bills | `rpc my_bills` (with report counts and open "partly paid" notes) |
| owner | Post a bill | upload to `bill-photos`, then `rpc create_bill` (published at once) |
| owner | Edit a bill | optional upload, then `rpc update_bill`; the old photo is deleted |
| owner | Mark paid, take down, publish again | `rpc set_bill_status` |
| owner | Notifications | `select` on `notifications`, `update` of `read` only |
| admin | All bills, reports, owners, stats | `rpc admin_bills`, `admin_reports`, `admin_owners`, `admin_stats` |
| admin | Take down / restore, close a report | `rpc set_bill_status`, `admin_resolve_report` |

## Bill lifecycle

| Status | Meaning | Visible to visitors |
|---|---|---|
| `draft` | Legacy bill waiting for a covered photo | no |
| `open` | Published | yes |
| `paid` | Resolved by the owner or the team | no |
| `withdrawn` | Taken down by the owner | no |
| `rejected` | Removed by the team; owners can't undo or edit it | no |

Allowed moves are listed once in `frontend/src/data/billStatus.js` and enforced by
`set_bill_status`. Owners: draft → open, open → paid / withdrawn, withdrawn → open, paid → open
(going live needs a photo). Admins: take down (→ rejected) from any state, restore rejected → open,
open ↔ paid. Owners get a notification when the team removes or restores their bill, and when a
visitor reports it as partly paid or wrong.

## Photos

`frontend/src/features/photos/`:

1. `decodePhoto` accepts JPEG or PNG up to 15 MB, at least 400 px on the short side and at most
   50 MP, applying the camera's rotation. PDFs are refused with a clear message.
2. `PhotoEditor` lets the owner drag black covers over personal details, rotate, undo, and move
   or resize covers from the keyboard.
3. `exportCovered` paints the photo and the covers into a new canvas and re-encodes it as JPEG,
   at most 2000 px and 900 KB. The covers become pixels; nothing under them survives, and
   re-encoding drops EXIF and GPS metadata.
4. The owner sees the exported file itself and must confirm they checked all of it.
5. `remote.js` uploads it as `<random uuid>.jpg`. The name never contains the owner id because it
   appears in public links. Storage records the uploader, and `create_bill` checks it.

The original stays in memory only while the editor is open and is released afterwards. This is a
trust-based pilot: nothing can prove a photo is fully covered, so the app says so, visitors can
report, and the team can take bills down.

## Folder conventions

**Frontend**: data access lives in `src/data/` (never call Supabase from a page).
`src/features/<name>/` holds a feature's components, hooks and pure logic (with `*.test.js` next
to it); `pages/` only put features together. Shared UI goes in `components/ui/`, marketing
illustrations in `components/illustrations/`.

**Supabase**:

```
migrations/   schema, access rules and functions, applied in order
functions/    Edge Functions (Deno); _shared/ holds pure helpers that Node tests too
tests/        npm test (helpers) and npm run test:db (migrations + access rules in PGlite)
rollback/     hand-run SQL to undo the pilot cutover
cutover/      read-only inventory queries
scripts/      maintainer tools that need the service-role key
```
