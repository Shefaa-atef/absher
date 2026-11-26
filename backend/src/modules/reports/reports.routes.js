import { Router } from 'express';
import * as reports from './reports.service.js';

const router = Router();

// Public: reporting doesn't need an account.
router.post('/', async (req, res) => {
  res.status(201).json(await reports.submit(req.body ?? {}, req.ip));
});

export default router;
