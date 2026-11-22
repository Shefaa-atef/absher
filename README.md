# Rizqa *(working name)*

> The name is not final. It is set in env files only, so a rename touches config, not code.
> See [docs/RENAMING.md](docs/RENAMING.md).

People post real bills they can't cover (electricity, rent, medical...). Strangers swipe through them
Tinder-style: **swipe left** to pass, **swipe right** to pay it.

## Repo layout

```
frontend/   React (Vite) web app
backend/    Node.js + Express REST API
supabase/   Postgres schema (migrations) + seed data
docs/       Project brief, architecture, editions, renaming
```

## Two editions

| | **Demo** (now) | **Publish** (real launch) |
|---|---|---|
| Swipe / bills / payments | yes | yes |
| AI agent that answers questions about the project | **on** | **off** |
| Database | Supabase | Supabase |

The agent is switched by one flag on each side and lives in its own folders, so it can be turned off
or deleted cleanly. See [docs/EDITIONS.md](docs/EDITIONS.md).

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

Fill in the Supabase keys (and `ANTHROPIC_API_KEY` for the demo agent), apply the schema in
`supabase/` (see [supabase/README.md](supabase/README.md)), then:

```powershell
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/health

## Docs

- [docs/PROJECT.md](docs/PROJECT.md): the idea, core flows, open questions
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces talk, API endpoints, folder conventions
- [docs/EDITIONS.md](docs/EDITIONS.md): demo vs publish, removing the agent
- [docs/RENAMING.md](docs/RENAMING.md): changing the app name
