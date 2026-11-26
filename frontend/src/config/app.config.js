// Single source of truth for the app's identity on the frontend.
// Values come from .env.demo / .env.publish (docs/RENAMING.md, docs/EDITIONS.md).
// Never hardcode the app name anywhere else: import appConfig.
const env = import.meta.env;

export const appConfig = {
  name: env.VITE_APP_NAME ?? 'Absher',
  tagline: env.VITE_APP_TAGLINE ?? '',
  edition: env.VITE_EDITION ?? 'demo', // 'demo' | 'publish'

  // 'local': everything runs in the browser with sample bills (no server needed).
  // 'remote': the Express API + Supabase.
  dataSource: env.VITE_DATA_SOURCE === 'remote' ? 'remote' : 'local',

  // '' means same origin (the Vite dev proxy). In production, the API's base URL.
  apiUrl: env.VITE_API_URL || '',
};
