import { randomUUID } from 'node:crypto';
import { config } from '../../config/index.js';
import { supabaseAdmin } from '../../lib/supabase.js';
import { badRequest, notFound } from '../../utils/httpError.js';

const FEED_SIZE = 20;

// Open bills this user hasn't swiped yet and didn't post (SQL function in the initial migration)
export async function getFeed(userId) {
  const { data, error } = await supabaseAdmin().rpc('get_bill_feed', { p_user_id: userId, p_limit: FEED_SIZE });
  if (error) throw error;
  return data;
}

export async function listMine(userId) {
  const { data, error } = await supabaseAdmin()
    .from('bills')
    .select('*')
    .eq('requester_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// Others can only see a bill while it's open; the owner always can.
export async function getById(billId, userId) {
  const { data, error } = await supabaseAdmin().from('bills').select('*').eq('id', billId).maybeSingle();
  if (error) throw error;
  if (!data || (data.status !== 'open' && data.requester_id !== userId)) throw notFound('Bill not found');
  return data;
}

export async function create(userId, input) {
  // TODO: proper validation (schema library), allowed currencies, max amount, proof required
  if (!input.billerName) throw badRequest('billerName is required');
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw badRequest('amountCents must be a positive integer');
  }
  const reference = typeof input.reference === 'string' ? input.reference.trim() : '';
  if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) {
    throw badRequest('reference must be 4-30 characters and contain at least three digits');
  }
  const bio = typeof input.bio === 'string' ? input.bio.trim() : '';
  if (bio.length < 3 || bio.length > 40) {
    throw badRequest('bio must be between 3 and 40 characters');
  }

  const { data, error } = await supabaseAdmin()
    .from('bills')
    .insert({
      requester_id: userId,
      biller_name: input.billerName,
      reference,
      bio,
      category: input.category ?? 'other',
      amount_cents: input.amountCents,
      currency: input.currency ?? 'USD',
      due_date: input.dueDate ?? null,
      story: input.story ?? null,
      proof_path: input.proofPath ?? null,
      status: 'pending_review', // never 'open' straight away: review comes first
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// The frontend uploads the proof file straight to Storage with this one-time URL,
// then sends the returned `path` as proofPath when creating the bill.
export async function createProofUploadUrl(userId) {
  const path = `${userId}/${randomUUID()}`;
  const { data, error } = await supabaseAdmin()
    .storage.from(config.supabase.proofsBucket)
    .createSignedUploadUrl(path);
  if (error) throw error;
  return { path, signedUrl: data.signedUrl, token: data.token };
}
