import { appConfig } from '../config/app.config.js';
import { local } from './local.js';
import { remote } from './remote.js';

// Pages import `data` and never care where it comes from.
// VITE_DATA_SOURCE=local runs the whole app in the browser with sample bills (demo build);
// VITE_DATA_SOURCE=remote talks to the Express API and Supabase (publish build).
export const data = appConfig.dataSource === 'remote' ? remote : local;

export { device, useSavedBills } from './device.js';
export { DEMO_ADMIN_EMAIL, DEMO_OWNER_EMAIL } from './seed.js';
