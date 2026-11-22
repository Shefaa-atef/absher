// Single source of truth for backend config. Env vars are read here only:
// import `config` everywhere else. Never hardcode the app name (docs/RENAMING.md).
const flag = (value) => value === 'true';

const aiAgent = flag(process.env.FEATURE_AI_AGENT);

export const config = {
  appName: process.env.APP_NAME ?? 'App',
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  // The only difference between the editions is the agent (docs/EDITIONS.md)
  edition: aiAgent ? 'demo' : 'publish',

  supabase: {
    url: process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    proofsBucket: 'bill-proofs',
  },

  features: {
    aiAgent, // DEMO ONLY
  },

  // DEMO ONLY
  agent: {
    model: process.env.AGENT_MODEL ?? 'claude-opus-5-5',
    effort: process.env.AGENT_EFFORT ?? 'low',
  },
};
