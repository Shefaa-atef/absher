import { Router } from 'express';
import { optionalAuth } from '../../middleware/optionalAuth.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as controller from './bills.controller.js';

const router = Router();

// Public: visitors browse and open bills without an account.
router.get('/feed', optionalAuth, controller.feed);

// Bill owners
router.get('/mine', requireAuth, controller.mine);
router.post('/proof-upload-url', requireAuth, controller.proofUploadUrl);
router.post('/', requireAuth, controller.create);
router.patch('/:id', requireAuth, controller.update);

router.get('/:id', optionalAuth, controller.getById);

export default router;
