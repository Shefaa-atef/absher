import { createClient } from '@supabase/supabase-js';

// The browser's Supabase client, with the public anon / publishable key only (never a service key).
// Row Level Security and the database functions decide what it may read and write.
// Created on first use so the in-browser demo (VITE_DATA_SOURCE=local) never needs Supabase keys.
let client;

export function getSupabase() {
  if (!client) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      throw new Error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy frontend/.env.example to frontend/.env.local.');
    }
    client = createClient(url, anonKey);
  }
  return client;
}
