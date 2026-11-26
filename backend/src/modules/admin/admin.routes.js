import { Router } from 'express';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as admin from './admin.service.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/review', async (_req, res) => {
  res.json({ bills: await admin.listPending() });
});

router.post('/bills/:id/status', async (req, res) => {
  res.json({ bill: await admin.setStatus(req.params.id, req.body?.status) });
});

router.get('/reports', async (req, res) => {
  res.json({ reports: await admin.listReports(req.query.show === 'all' ? 'all' : 'open') });
});

router.post('/reports/:id/resolve', async (req, res) => {
  res.json({ report: await admin.resolveReport(req.params.id, req.body?.resolution) });
});

router.get('/bills', async (_req, res) => {
  res.json({ bills: await admin.listBills() });
});

router.get('/owners', async (_req, res) => {
  res.json({ owners: await admin.listOwners() });
});

router.get('/stats', async (_req, res) => {
  res.json({ stats: await admin.stats() });
});

export default router;
