# App identity

The product is named **Absher**. The browser title and API responses read the app name from
configuration, with Absher as the default. Keep the environment values in sync with that default:

## Product name configuration

| Where | What |
|---|---|
| `backend/.env` (and `.env.example`) | `APP_NAME=Absher` |
| `frontend/.env.demo`, `frontend/.env.publish` | `VITE_APP_NAME=Absher`, `VITE_APP_TAGLINE=` |

These values control:

- the browser tab title (`index.html` reads `%VITE_APP_NAME%`)
- UI references through `frontend/src/config/app.config.js`
- API responses and logs through `backend/src/config/index.js`

## Repository names

The GitHub repository is `Shefaa-atef/Absher` and the workspace folder is `Absher`, matching the
product name. Both were previously named `Rizqa`; GitHub redirects the old repository URL.

## Rule for new code

Use `appConfig.name` (frontend) or `config.appName` (backend) instead of repeating the configured
product name in new UI or copy.
