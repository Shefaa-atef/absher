import { supabaseAdmin } from '../../lib/supabase.js';
import { badRequest } from '../../utils/httpError.js';

const DIRECTIONS = ['pass', 'pay'];

// One swipe per user per bill. Swiping again overwrites the earlier one.
export async function recordSwipe(userId, billId, direction) {
  if (!billId) throw badRequest('billId is required');
  if (!DIRECTIONS.includes(direction)) throw badRequest(`direction must be one of: ${DIRECTIONS.join(', ')}`);

  const { data, error } = await supabaseAdmin()
    .from('swipes')
    .upsert({ payer_id: userId, bill_id: billId, direction }, { onConflict: 'payer_id,bill_id' })
    .select()
    .single();
  if (error) throw error;

  // A 'pay' swipe doesn't move money by itself: the frontend then calls POST /api/payments.
  return data;
}
