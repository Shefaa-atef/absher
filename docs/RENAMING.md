# Renaming the app

The name is **config, not code**. Package names and folders are generic (`frontend`, `backend`,
`workspace-root`), so a new name only needs these changes:

## Required

| Where | What |
|---|---|
| `backend/.env` (and `.env.example`) | `APP_NAME=` |
| `frontend/.env.demo`, `frontend/.env.publish` | `VITE_APP_NAME=`, `VITE_APP_TAGLINE=` |

That covers:

- the browser tab title (`index.html` reads `%VITE_APP_NAME%`)
- every place in the UI (through `frontend/src/config/app.config.js`)
- API responses and logs (through `backend/src/config/index.js`)
- the AI agent's answers (knowledge files use the `{{APP_NAME}}` placeholder)

## Optional / outside the code

- The root folder name (`Rizqa/`) and the git repo name
- The Supabase project name (dashboard)
- The heading in the root `README.md`
- Domain, logo and favicon in `frontend/public/`

## Rule for new code

Never type the name in code or copy. Use `appConfig.name` (frontend), `config.appName` (backend),
or `{{APP_NAME}}` (agent knowledge files).
