# Absher

Absher helps people share bills they cannot cover and lets others discover ways to help. People
can browse bills and pay the biller directly; Absher does not collect or process payments.

People post real bills they can't cover (electricity, rent, medical...). Strangers swipe through them
Tinder-style: **swipe left** to pass, **swipe right** to pay it.

Owners cover their personal details on the bill photo in the browser and publish the bill
themselves; only the covered copy is uploaded. Visitors can report a bill, and the team can take
it down.

## Repo layout

```
frontend/   React (Vite) web app
supabase/   Postgres migrations, access rules, the report-bill Edge Function, tests
docs/       Project brief, architecture, editions, cutover runbook, renaming
backend/    Legacy Express API, kept only until the cutover is complete (docs/CUTOVER.md)
```

## Build modes

`demo` and `publish` are separate Vite build modes with the same features. The demo runs entirely in the
browser on sample bills (no keys needed, `npm run dev`); publish talks to Supabase directly.
There is no chatbot.

See [docs/EDITIONS.md](docs/EDITIONS.md) for the build-mode details.

The [hosted app](https://shefaa-atef.github.io/absher/) uses the publish edition. Configure the public Supabase URL and key in `frontend/.env.local`, then run `npm run build:pages` to build for GitHub Pages.

Email links are pending SMTP setup. To include a public test-only reviewer account on the sign-in page, set `VITE_REVIEWER_EMAIL` and `VITE_REVIEWER_PASSWORD` for the publish build. These values are public in the compiled site. Use a dedicated account with no admin access. Set `VITE_EMAIL_LINKS_ENABLED=true` once live email delivery is verified.

## Getting started

```powershell
npm install
```

```powershell
npm run dev
```

That opens the demo at http://localhost:5173. To run against Supabase instead:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
```

Fill in the Supabase URL and anon key, apply the schema and deploy the function
(see [supabase/README.md](supabase/README.md)), then:

```powershell
npm run dev:publish
```

## Tests

```powershell
npm test
```

```powershell
npm run test:db
```

`test:db` runs the migrations and access rules in an embedded Postgres; install PGlite once with
`npm install -D @electric-sql/pglite`.

## Docs

- [docs/PROJECT.md](docs/PROJECT.md): the idea, core flows, open questions
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces talk, access rules, photos, folder conventions
- [docs/CUTOVER.md](docs/CUTOVER.md): switching from the Express API, rollback, release checks
- [docs/EDITIONS.md](docs/EDITIONS.md): demo and publish build modes
- [docs/RENAMING.md](docs/RENAMING.md): changing the app name

## Contributors

Aya built the original Bills database in Supabase, the bill-processing prototype, the password sign-in helper, and the owner-side bill removal confirmation. The submission migrates her existing database in place. The submission build uses her password sign-in approach for existing accounts and adapts the confirmation for taking bills down.
