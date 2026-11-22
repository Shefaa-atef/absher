import { supabaseAdmin } from '../../lib/supabase.js';
import { notFound } from '../../utils/httpError.js';

// Fields a user may change on their own profile (everything else is server-controlled)
const EDITABLE = ['display_name', 'avatar_url', 'city', 'bio'];

export async function getProfile(userId) {
  const { data, error } = await supabaseAdmin().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  if (!data) throw notFound('Profile not found');
  return data;
}

export async function updateProfile(userId, input) {
  const patch = Object.fromEntries(Object.entries(input).filter(([key]) => EDITABLE.includes(key)));

  const { data, error } = await supabaseAdmin()
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
