# Absher

Absher helps people share bills they cannot cover and lets others discover ways to help. People
can browse bills and pay the biller directly; Absher does not collect or process payments.

People post real bills they can't cover (electricity, rent, medical...). Strangers swipe through them
Tinder-style: **swipe left** to pass, **swipe right** to pay it.

## Repo layout

```
frontend/   React (Vite) web app
backend/    Node.js + Express REST API
supabase/   Postgres schema (migrations) + seed data
docs/       Project brief, architecture, editions, renaming
```

## Build modes

`demo` and `publish` are separate Vite build modes with the same features. The demo runs entirely in the
browser on sample bills (no keys needed, `npm run dev`); publish uses the Express API and Supabase.
There is no chatbot. Future AI work is limited to privacy checks on uploaded bill images and is not
implemented yet.

See [docs/EDITIONS.md](docs/EDITIONS.md) for the build-mode details.

## Getting started

```powershell
npm install
```

```powershell
Copy-Item backend/.env.example backend/.env
```

```powershell
Copy-Item frontend/.env.example frontend/.env.local
```

Fill in the Supabase keys, apply the schema in `supabase/` (see [supabase/README.md](supabase/README.md)), then:

```powershell
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/health

## Docs

- [docs/PROJECT.md](docs/PROJECT.md): the idea, core flows, open questions
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces talk, API endpoints, folder conventions
- [docs/EDITIONS.md](docs/EDITIONS.md): demo and publish build modes
- [docs/RENAMING.md](docs/RENAMING.md): changing the app name
