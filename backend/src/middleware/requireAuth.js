import { supabaseAdmin } from '../lib/supabase.js';
import { unauthorized } from '../utils/httpError.js';

// Checks the Supabase access token sent by the frontend ("Authorization: Bearer <token>")
// and puts the user on req.user. Express 5 forwards thrown errors to the error handler.
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized();

  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data?.user) throw unauthorized('Invalid or expired session');

  req.user = data.user;
  next();
}
