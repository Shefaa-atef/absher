// Single source of truth for the app's identity and feature flags on the frontend.
// Values come from .env.demo / .env.publish (docs/RENAMING.md, docs/EDITIONS.md).
// Never hardcode the app name anywhere else: import appConfig.
const env = import.meta.env;

export const appConfig = {
  name: env.VITE_APP_NAME ?? 'App',
  tagline: env.VITE_APP_TAGLINE ?? '',
  edition: env.VITE_EDITION ?? 'demo', // 'demo' | 'publish'

  // '' means same origin (the Vite dev proxy). In production, the API's base URL.
  apiUrl: env.VITE_API_URL || '',

  features: {
    aiAgent: env.VITE_FEATURE_AI_AGENT === 'true', // DEMO ONLY
  },
};
