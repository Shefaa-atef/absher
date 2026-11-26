import { appConfig } from '../config/app.config.js';
import { getSupabase } from './supabase.js';

// Thin fetch wrapper for the Express API. Sends the Supabase access token when there is a session,
// so public routes still work for visitors. Errors carry `status` and the server's `details`.
async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${appConfig.apiUrl}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(payload?.error?.message ?? `Request failed (${res.status})`);
    error.status = res.status;
    error.details = payload?.error?.details;
    throw error;
  }
  return payload;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
