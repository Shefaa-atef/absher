import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as controller from './payments.controller.js';

const router = Router();
router.use(requireAuth);

router.post('/', controller.start);
router.get('/mine', controller.mine);
// TODO: POST /webhook (no requireAuth, verified by the provider's signature instead)

export default router;
