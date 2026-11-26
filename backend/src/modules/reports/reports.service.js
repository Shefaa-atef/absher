import { createHash } from 'node:crypto';
import { config } from '../../config/index.js';
import { supabaseAdmin } from '../../lib/supabase.js';
import { badRequest, conflict, notFound, tooManyRequests } from '../../utils/httpError.js';

const TYPES = ['paid', 'partial', 'false'];

const hash = (value) => createHash('sha256').update(`${config.reports.salt}:${value}`).digest('hex');

async function countSince(column, key, since) {
  const { count, error } = await supabaseAdmin()
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq(column, key)
    .gte('created_at', since);
  if (error) throw error;
  return count ?? 0;
}

// Anyone can report an open bill without an account. A browser can send each report type once
// per bill, and both the browser and the IP address are rate limited.
// "Partly paid" and "false" reports notify the owner.
export async function submit({ billId, type, note, clientId }, ip) {
  if (!billId) throw badRequest('billId is required');
  if (!TYPES.includes(type)) throw badRequest(`type must be one of: ${TYPES.join(', ')}`);
  if (typeof clientId !== 'string' || clientId.length < 8 || clientId.length > 100) {
    throw badRequest('clientId is required');
  }
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, 300) : '';

  const { data: bill, error: billError } = await supabaseAdmin()
    .from('bills')
    .select('id, status, requester_id')
    .eq('id', billId)
    .maybeSingle();
  if (billError) throw billError;
  if (!bill || bill.status !== 'open') throw notFound('Bill not found');

  const reporterKey = hash(`client:${clientId}`);
  const ipKey = hash(`ip:${ip ?? 'unknown'}`);

  const { data: existing, error: existingError } = await supabaseAdmin()
    .from('reports')
    .select('id')
    .eq('bill_id', billId)
    .eq('type', type)
    .eq('reporter_key', reporterKey)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) throw conflict('Report already sent', { code: 'duplicate' });

  const since = new Date(Date.now() - config.reports.windowMs).toISOString();
  const [byClient, byIp] = await Promise.all([
    countSince('reporter_key', reporterKey, since),
    countSince('ip_key', ipKey, since),
  ]);
  if (byClient >= config.reports.maxPerWindow || byIp >= config.reports.maxPerIpPerWindow) {
    throw tooManyRequests('Too many reports', {
      code: 'rate',
      max: config.reports.maxPerWindow,
      windowMinutes: config.reports.windowMs / 60000,
    });
  }

  const { error } = await supabaseAdmin().from('reports').insert({
    bill_id: billId,
    type,
    note: cleanNote || null,
    reporter_key: reporterKey,
    ip_key: ipKey,
  });
  if (error?.code === '23505') throw conflict('Report already sent', { code: 'duplicate' });
  if (error) throw error;

  if (type === 'partial' || type === 'false') {
    const { error: notifyError } = await supabaseAdmin()
      .from('notifications')
      .insert({ user_id: bill.requester_id, bill_id: billId, kind: type });
    if (notifyError) throw notifyError;
  }

  return { result: 'ok' };
}
