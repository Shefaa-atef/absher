# Build modes: Demo and Publish

Both modes have the same features. The **demo** build runs entirely in the browser on sample bills
(`VITE_DATA_SOURCE=local`), so it can be shown without a server. The **publish** build uses the Express API
and Supabase (`VITE_DATA_SOURCE=remote`). The former chatbot has been removed.
Future AI work is limited to detecting personal information in uploaded bill photos before
publication; that capability is not implemented yet.

## Frontend builds

```powershell
npm run build:demo
```

```powershell
npm run build:publish
```

The Vite mode comes from the matching `.env.demo` or `.env.publish` file. Set `APP_EDITION` in
`backend/.env` to the corresponding mode if the health endpoint needs to report it.

## Trying the demo

`npm run dev` opens the demo. Sign-in is instant there (no email). Ready-made accounts:

- `abu.mohammad@example.com`: a bill owner with a "partly paid" report waiting
- `admin@absher.jo`: the admin area at `/admin`

Account > الحساب has a button that resets the sample data.

## Languages

The site is in Arabic (default, right-to-left) and English. Visitors switch with the عربي / EN toggle in the header;
the choice is remembered on the device, and `?lang=en` in a link opens the English version.

Strings live next to the code that uses them as `{ ar, en }` pairs, read with `tx()` from `useI18n()`
(`frontend/src/i18n/I18nProvider.jsx`). Shared words (currency, statuses) are in `frontend/src/i18n/terms.js`.
What people write themselves (bios, stories, biller names) is shown as written, with `dir="auto"`.
