// Single source of truth for backend config. Env vars are read here only:
// import `config` everywhere else. Never hardcode the app name (docs/RENAMING.md).
export const config = {
  appName: process.env.APP_NAME ?? 'Absher',
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  edition: process.env.APP_EDITION ?? 'demo',

  supabase: {
    url: process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    proofsBucket: 'bill-proofs',
  },
};
