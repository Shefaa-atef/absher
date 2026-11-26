# Architecture

```
 Browser (React / Vite)
   |  Supabase Auth (sign in / sign up)  ------------------>  Supabase Auth
   |
   |  /api/*  + "Authorization: Bearer <supabase access token>"
   v
 Express API (Node.js)
   |-- requireAuth: verifies the token with Supabase
   |-- modules: profiles, bills, swipes, payments, reports, notifications, admin
   v
 Supabase Postgres (service-role key, server side only)  + Storage (bill proofs)
```

## Rules

- **The frontend uses Supabase only for auth.** All data reads and writes go through the Express API.
  The one exception is uploading a bill's proof file, which goes straight to Storage through a one-time URL the API hands out.
- **The service-role key never leaves the backend.** The frontend only has the public anon key.
- **Row Level Security is on for every table** as a second line of defence, even though the API uses the service role.
- **The app name is never hardcoded.** Read it from `frontend/src/config/app.config.js` or `backend/src/config/index.js`.

## Data modes

The frontend reads and writes through one interface, `frontend/src/data/index.js`, with two implementations:

| `VITE_DATA_SOURCE` | Used by | What it does |
|---|---|---|
| `local` | `.env.demo` (`npm run dev`, `build:demo`) | Runs entirely in the browser with sample bills in localStorage. No server or keys needed. Sign-in is instant (no email). |
| `remote` | `.env.publish` (`build:publish`) | Express API + Supabase, as described above. |

Saved bills and the anonymous reporter id are kept on the visitor's device in both modes (`data/device.js`).

## API endpoints

Visitors browse, save and report without an account. Only bill owners and admins sign in.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | no | Liveness check, returns app name + edition |
| GET | `/api/bills/feed` | optional | Open bills, newest first; reported ("low priority") bills last. Signed-in owners don't see their own |
| GET | `/api/bills/:id` | optional | One open bill (owners also see their own unpublished bills) |
| POST | `/api/reports` | no | Report a bill `{ billId, type: paid \| partial \| false, note?, clientId }`. One per type per browser, rate limited by browser and IP |
| GET | `/api/profiles/me` | yes | Current user's profile (includes `is_admin`) |
| PATCH | `/api/profiles/me` | yes | Update own profile |
| GET | `/api/bills/mine` | yes | Bills I posted, with report counts and open "partly paid" notes |
| POST | `/api/bills/proof-upload-url` | yes | One-time URL for uploading a bill's proof to Storage |
| POST | `/api/bills` | yes | Post a new bill (goes to review) |
| PATCH | `/api/bills/:id` | yes | Edit my bill; closes open "partly paid" reports; a rejected bill goes back to review |
| GET | `/api/notifications` | yes | My notifications (review decisions, reports) |
| POST | `/api/notifications/read` | yes | Mark all as read |
| POST | `/api/swipes` | yes | Record a swipe for signed-in visitors `{ billId, direction }` |
| POST | `/api/payments` | yes | Start paying a bill (not wired to a provider yet) |
| GET | `/api/payments/mine` | yes | Payments I made |
| GET | `/api/admin/review` | admin | Bills waiting for review |
| POST | `/api/admin/bills/:id/status` | admin | `{ status: open \| rejected \| pending_review }`; notifies the owner when leaving review |
| GET | `/api/admin/reports?show=open\|all` | admin | Reports with their bills |
| POST | `/api/admin/reports/:id/resolve` | admin | `{ resolution: restored \| upheld \| dismissed }`; upholding a "false" report hides the bill |
| GET | `/api/admin/bills` | admin | All bills with report counts and priority |
| GET | `/api/admin/owners` | admin | Bill owners (emails masked) |
| GET | `/api/admin/stats` | admin | Counts and totals |

"Paid" and "false" reports are unverified claims: they move a bill to the end of the deck until an admin
restores it or dismisses the report. They never change the amount or delete the bill.

## Future AI scope

There is no chatbot or AI API in the app. A future image-privacy check may flag personal information
in uploaded bill photos before publication; that feature is not implemented yet.

Bill references and short bios are public fields. The follow-up migration adds them without changing
existing rows; newly posted bills require both fields.

## Folder conventions

**Backend** (`backend/src/modules/<name>/`): each feature is one folder:

- `<name>.routes.js`: Express router, URLs only
- `<name>.controller.js`: reads the request, sends the response
- `<name>.service.js`: business logic and database calls

**Frontend**: data access lives in `src/data/` (never call `fetch` or Supabase from a page).
`src/features/<name>/` holds a feature's components and hooks; `pages/` only put features together.
Shared UI goes in `components/ui/`, marketing illustrations in `components/illustrations/`.
