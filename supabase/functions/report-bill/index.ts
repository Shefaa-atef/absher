// report-bill: visitors report a bill as paid, partly paid or wrong, without an account.
//
// The browser sends { billId, type, note?, clientId }. This function hashes the browser id and the
// IP with a secret salt (raw values never reach the database) and calls public.submit_report with
// the service role, which deduplicates, rate limits, stores the report and notifies the owner.
// Reports are claims: nothing here marks a bill paid or hides it.
//
// Secrets: REPORT_HASH_SALT (32+ random characters, keep it stable), optional ALLOWED_ORIGINS
// (comma-separated). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by the platform.
// Deploy with: npx supabase functions deploy report-bill --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import { clientIp, corsHeaders, hashKey, MAX_BODY_BYTES, parseReport, responseFor } from '../_shared/report.ts';

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'), allowedOrigins);
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  const salt = Deno.env.get('REPORT_HASH_SALT') ?? '';
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (salt.length < 32 || !url || !serviceKey) {
    console.error('report-bill: set REPORT_HASH_SALT (32+ characters) with `supabase secrets set`');
    return reply(503, { error: 'not_configured' });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { error: 'too_large' });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: 'invalid_json' });
  }

  const parsed = parseReport(body);
  if (!parsed.ok) return reply(400, { error: parsed.error });
  const { billId, type, note, clientId } = parsed.value;

  const [reporterKey, ipKey] = await Promise.all([
    hashKey(salt, `client:${clientId}`),
    hashKey(salt, `ip:${clientIp(req.headers)}`),
  ]);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc('submit_report', {
    p_bill_id: billId,
    p_type: type,
    p_note: note,
    p_reporter_key: reporterKey,
    p_ip_key: ipKey,
  });
  if (error) {
    console.error('report-bill: submit_report failed', error.message);
    return reply(500, { error: 'failed' });
  }

  const { status, body: out } = responseFor(data);
  return reply(status, out);
});
