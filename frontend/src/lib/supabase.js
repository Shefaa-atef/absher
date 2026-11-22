import { createClient } from '@supabase/supabase-js';

// The frontend uses Supabase for AUTH ONLY (sign in, sign up, session).
// All data goes through the Express API: see ./api.js.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy frontend/.env.example to frontend/.env.local.');
}

export const supabase = createClient(url, anonKey);
