# Build modes: Demo and Publish

Both modes have the same features and rules. The **demo** build runs entirely in the browser on
sample bills (`VITE_DATA_SOURCE=local`), so it can be shown without a server. The **publish** build
talks to Supabase directly (`VITE_DATA_SOURCE=remote`); see [ARCHITECTURE.md](ARCHITECTURE.md).
There is no chatbot. Optional OCR suggestions on covered photos are a possible later step
([CUTOVER.md](CUTOVER.md), "Later") and are not implemented.

## Frontend builds

```powershell
npm run build:demo
```

```powershell
npm run build:publish
```

The Vite mode comes from the matching `.env.demo` or `.env.publish` file. `npm run dev:publish`
runs the publish mode locally against the Supabase project in `frontend/.env.local`.

## Trying the demo

`npm run dev` opens the demo. Sign-in is instant there (no email). Ready-made accounts:

- `abu.mohammad@example.com`: a bill owner with a "partly paid" report waiting. Their sample bills
  have no photo yet, like legacy bills after the cutover: editing one asks for a covered photo.
- `reem@example.com`: has a draft bill waiting for a covered photo
- `admin@absher.jo`: the admin area at `/admin`

Bills posted in the demo go through the same photo covering step and are published at once.

Account > الحساب has a button that resets the sample data.

## Languages

The site is in Arabic (default, right-to-left) and English. Visitors switch with the عربي / EN toggle in the header;
the choice is remembered on the device, and `?lang=en` in a link opens the English version.

Strings live next to the code that uses them as `{ ar, en }` pairs, read with `tx()` from `useI18n()`
(`frontend/src/i18n/I18nProvider.jsx`). Shared words (currency, statuses) are in `frontend/src/i18n/terms.js`.
What people write themselves (bios, stories, biller names) is shown as written, with `dir="auto"`.
