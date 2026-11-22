import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as controller from './profiles.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/me', controller.getMe);
router.patch('/me', controller.updateMe);

export default router;
