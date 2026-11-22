import { supabaseAdmin } from '../../lib/supabase.js';
import { notImplemented } from '../../utils/httpError.js';

// The payment provider isn't chosen yet (docs/PROJECT.md, open questions).
// Keep all provider-specific code in this module (for example a ./providers/<name>.js file)
// so the rest of the app never depends on which provider is used.

export async function startPayment(_userId, _billId, _amountCents) {
  // TODO:
  // 1. Load the bill and check it's 'open' and not the payer's own
  // 2. Insert a 'pending' row in payments
  // 3. Create the charge / checkout session with the provider and return what the frontend needs
  // 4. The provider's webhook marks the payment 'succeeded' and the bill 'funded'
  throw notImplemented('Payments are not set up yet');
}

export async function listMine(userId) {
  const { data, error } = await supabaseAdmin()
    .from('payments')
    .select('*, bill:bills(id, biller_name, category, amount_cents, currency, status)')
    .eq('payer_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
