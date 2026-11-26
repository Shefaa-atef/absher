import { randomUUID } from 'node:crypto';
import { config } from '../../config/index.js';
import { supabaseAdmin } from '../../lib/supabase.js';
import { badRequest, notFound } from '../../utils/httpError.js';
import { presentBill, presentBills } from './bills.present.js';
import { validateBillInput } from './bills.validation.js';

const FEED_SIZE = 60;

// Public deck: open bills, newest first, with reported ("low priority") bills moved to the end.
// Signed-in owners don't see their own bills.
export async function getFeed(userId) {
  let query = supabaseAdmin()
    .from('bills')
    .select('*')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(FEED_SIZE);
  if (userId) query = query.neq('requester_id', userId);

  const { data, error } = await query;
  if (error) throw error;
  const bills = await presentBills(data);
  return [...bills.filter((bill) => !bill.low_priority), ...bills.filter((bill) => bill.low_priority)];
}

export async function listMine(userId) {
  const { data, error } = await supabaseAdmin()
    .from('bills')
    .select('*')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return presentBills(data, { view: 'owner' });
}

// Anyone can see a bill while it's open; the owner always can.
export async function getById(billId, userId) {
  const { data, error } = await supabaseAdmin().from('bills').select('*').eq('id', billId).maybeSingle();
  if (error) throw error;
  const isOwner = Boolean(userId) && data?.requester_id === userId;
  if (!data || (data.status !== 'open' && !isOwner)) throw notFound('Bill not found');
  return presentBill(data, { view: isOwner ? 'owner' : 'public' });
}

export async function create(userId, input) {
  if (typeof input.proofPath !== 'string' || !input.proofPath.startsWith(`${userId}/`)) {
    throw badRequest('proofPath is required');
  }
  const { data, error } = await supabaseAdmin()
    .from('bills')
    .insert({
      ...validateBillInput(input),
      requester_id: userId,
      proof_path: input.proofPath,
      proof_kind: input.proofKind ?? 'image',
      status: 'pending_review', // never 'open' straight away: review comes first
    })
    .select()
    .single();
  if (error) throw error;
  return presentBill(data, { view: 'owner' });
}

// Owners can correct their bill at any time (for example after a partial payment).
// Saving closes open "partly paid" reports, and a rejected bill goes back to review.
export async function update(userId, billId, input) {
  const { data: existing, error: readError } = await supabaseAdmin()
    .from('bills')
    .select('id, requester_id, status')
    .eq('id', billId)
    .maybeSingle();
  if (readError) throw readError;
  if (!existing || existing.requester_id !== userId) throw notFound('Bill not found');

  const patch = validateBillInput(input);
  if (input.proofPath) {
    if (typeof input.proofPath !== 'string' || !input.proofPath.startsWith(`${userId}/`)) {
      throw badRequest('proofPath does not belong to this user');
    }
    patch.proof_path = input.proofPath;
    patch.proof_kind = input.proofKind ?? 'image';
  }
  if (existing.status === 'rejected') patch.status = 'pending_review';

  const { data, error } = await supabaseAdmin().from('bills').update(patch).eq('id', billId).select().single();
  if (error) throw error;

  const { error: reportsError } = await supabaseAdmin()
    .from('reports')
    .update({ resolved: true, resolution: 'dismissed' })
    .eq('bill_id', billId)
    .eq('type', 'partial')
    .eq('resolved', false);
  if (reportsError) throw reportsError;

  return presentBill(data, { view: 'owner' });
}

// The frontend uploads the proof file straight to Storage with this one-time URL,
// then sends the returned `path` as proofPath when creating or editing the bill.
export async function createProofUploadUrl(userId) {
  const path = `${userId}/${randomUUID()}`;
  const { data, error } = await supabaseAdmin()
    .storage.from(config.supabase.proofsBucket)
    .createSignedUploadUrl(path);
  if (error) throw error;
  return { path, signedUrl: data.signedUrl, token: data.token };
}
