import { supabaseAdmin } from '../lib/supabase.js';
import { forbidden } from '../utils/httpError.js';

// Use after requireAuth. Admin accounts are flagged in profiles.is_admin; there is no public sign-up for them.
export async function requireAdmin(req, _res, next) {
  const { data, error } = await supabaseAdmin().from('profiles').select('is_admin').eq('id', req.user.id).maybeSingle();
  if (error) throw error;
  if (!data?.is_admin) throw forbidden('Admins only');
  next();
}
