# Architecture

```
 Browser (React / Vite)
   |  Supabase Auth (sign in / sign up)  ------------------>  Supabase Auth
   |
   |  /api/*  + "Authorization: Bearer <supabase access token>"
   v
 Express API (Node.js)
   |-- requireAuth: verifies the token with Supabase
   |-- modules: profiles, bills, swipes, payments
   v
 Supabase Postgres (service-role key, server side only)  + Storage (bill proofs)
```

## Rules

- **The frontend uses Supabase only for auth.** All data reads and writes go through the Express API.
  The one exception is uploading a bill's proof file, which goes straight to Storage through a one-time URL the API hands out.
- **The service-role key never leaves the backend.** The frontend only has the public anon key.
- **Row Level Security is on for every table** as a second line of defence, even though the API uses the service role.
- **The app name is never hardcoded.** Read it from `frontend/src/config/app.config.js` or `backend/src/config/index.js`.

## API endpoints (planned)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | no | Liveness check, returns app name + edition |
| GET | `/api/profiles/me` | yes | Current user's profile |
| PATCH | `/api/profiles/me` | yes | Update own profile |
| GET | `/api/bills/feed` | yes | Next open bills for the swipe deck (not yet swiped) |
| GET | `/api/bills/mine` | yes | Bills I posted |
| POST | `/api/bills/proof-upload-url` | yes | One-time URL for uploading a bill's proof to Storage |
| POST | `/api/bills` | yes | Post a new bill, including its public payment reference and short bio |
| GET | `/api/bills/:id` | yes | One bill |
| POST | `/api/swipes` | yes | Record a swipe `{ billId, direction: "pass" \| "pay" }` |
| POST | `/api/payments` | yes | Start paying a bill |
| GET | `/api/payments/mine` | yes | Payments I made |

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

**Frontend** (`frontend/src/features/<name>/`): each feature keeps its own `api.js`, `components/`
and hooks. `pages/` only put features together. Shared UI goes in `components/ui/`.
