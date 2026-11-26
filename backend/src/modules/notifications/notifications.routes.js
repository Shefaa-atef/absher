import { Router } from 'express';
import { supabaseAdmin } from '../../lib/supabase.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);

// The signed-in owner's notifications, newest first, with a short summary of the bill.
router.get('/', async (req, res) => {
  const { data, error } = await supabaseAdmin()
    .from('notifications')
    .select('id, bill_id, kind, read, created_at, bill:bills(id, bio, amount_cents, currency, status)')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  res.json({ notifications: data });
});

router.post('/read', async (req, res) => {
  const { error } = await supabaseAdmin()
    .from('notifications')
    .update({ read: true })
    .eq('user_id', req.user.id)
    .eq('read', false);
  if (error) throw error;
  res.json({ ok: true });
});

export default router;
