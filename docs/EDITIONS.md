# Build modes: Demo and Publish

Both modes use the same Supabase-backed application features. The former chatbot has been removed.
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
