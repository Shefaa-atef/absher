import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import * as controller from './bills.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/feed', controller.feed);
router.get('/mine', controller.mine);
router.post('/proof-upload-url', controller.proofUploadUrl);
router.post('/', controller.create);
router.get('/:id', controller.getById);

export default router;
