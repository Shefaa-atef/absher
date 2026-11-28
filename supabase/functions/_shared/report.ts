// Pure helpers for the report-bill Edge Function. No Deno or network APIs here, so the same file
// runs under Node in `npm test` (supabase/tests/report.test.mjs).

export const REPORT_TYPES = ['paid', 'partial', 'false'];
export const MAX_BODY_BYTES = 4096;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ReportInput = { billId: string; type: string; note: string | null; clientId: string };
export type Parsed = { ok: true; value: ReportInput } | { ok: false; error: string };

// Checks the request body: { billId, type, note?, clientId }.
// clientId is a random id the browser keeps; it can be reset, so it only slows repeat reports down.
export function parseReport(body: unknown): Parsed {
  if (!body || typeof body !== 'object') return { ok: false, error: 'invalid_body' };
  const { billId, type, note, clientId } = body as Record<string, unknown>;
  if (typeof billId !== 'string' || !UUID.test(billId)) return { ok: false, error: 'invalid_bill' };
  if (typeof type !== 'string' || !REPORT_TYPES.includes(type)) return { ok: false, error: 'invalid_type' };
  if (typeof clientId !== 'string' || clientId.length < 8 || clientId.length > 100) return { ok: false, error: 'invalid_client' };
  if (note !== undefined && note !== null && typeof note !== 'string') return { ok: false, error: 'invalid_note' };
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, 300) : '';
  return { ok: true, value: { billId: billId.toLowerCase(), type, note: cleanNote || null, clientId } };
}

// Best effort: the platform's own client IP header first, then the usual proxy headers.
// IP limits are a speed bump, not identification (shared networks, VPNs).
export function clientIp(headers: Headers): string {
  const direct = headers.get('cf-connecting-ip') ?? headers.get('x-real-ip');
  if (direct?.trim()) return direct.trim();
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || 'unknown';
}

// SHA-256 of "<salt>:<value>" in hex. Same scheme as the old Express API, so keeping the same
// salt keeps duplicate checks working across the cutover.
export async function hashKey(salt: string, value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${value}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// CORS: the listed origins, or any origin when the list is empty (reports need no cookies).
export function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  const allowOrigin = !allowed.length ? '*' : origin && allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    Vary: 'Origin',
  };
}

// Maps the database's answer (public.submit_report) to an HTTP response.
export function responseFor(result: unknown): { status: number; body: Record<string, unknown> } {
  const outcome = (result as { result?: string } | null)?.result;
  if (outcome === 'ok') return { status: 201, body: { result: 'ok' } };
  if (outcome === 'duplicate') return { status: 409, body: { result: 'duplicate' } };
  if (outcome === 'rate') {
    const { max, windowMinutes } = result as { max?: number; windowMinutes?: number };
    return { status: 429, body: { result: 'rate', max, windowMinutes } };
  }
  if (outcome === 'not_found') return { status: 404, body: { result: 'not_found' } };
  return { status: 500, body: { error: 'failed' } };
}
