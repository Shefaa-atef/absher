import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as controller from './swipes.controller.js';

const router = Router();
router.use(requireAuth);

router.post('/', controller.create);

export default router;
