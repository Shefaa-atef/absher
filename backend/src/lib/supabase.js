import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';

let client;

// Server-side admin client (service-role key). It BYPASSES Row Level Security,
// so every service function must scope its queries to the current user itself.
// Created on first use, so the server can start (and /api/health answers) before keys are set.
export function supabaseAdmin() {
  if (!client) {
    const { url, serviceRoleKey } = config.supabase;
    if (!url || !serviceRoleKey) {
      throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (see backend/.env.example)');
    }
    client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
