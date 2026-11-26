import { supabaseAdmin } from '../lib/supabase.js';

// Like requireAuth, but lets anonymous visitors through. Sets req.user only when a valid token is sent.
// Public routes (browsing open bills) use this so signed-in owners don't see their own bills in the deck.
export async function optionalAuth(req, _res, next) {
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    const { data } = await supabaseAdmin().auth.getUser(token);
    if (data?.user) req.user = data.user;
  }
  next();
}
