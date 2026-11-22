// DEMO ONLY: mounted only when FEATURE_AI_AGENT=true (see routes/index.js).
import { Router } from 'express';
import * as controller from './agent.controller.js';

const router = Router();

// Public on purpose: visitors can ask about the project without an account.
// TODO: add rate limiting before the demo goes online (every call costs API credits).
router.post('/chat', controller.chat);

export default router;
