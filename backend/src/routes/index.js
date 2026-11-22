import { Router } from 'express';
import { config } from '../config/index.js';
import healthRoutes from '../modules/health/health.routes.js';
import profilesRoutes from '../modules/profiles/profiles.routes.js';
import billsRoutes from '../modules/bills/bills.routes.js';
import swipesRoutes from '../modules/swipes/swipes.routes.js';
import paymentsRoutes from '../modules/payments/payments.routes.js';

// Mounted at /api in app.js
export async function buildApiRouter() {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/profiles', profilesRoutes);
  router.use('/bills', billsRoutes);
  router.use('/swipes', swipesRoutes);
  router.use('/payments', paymentsRoutes);

  // ---- DEMO ONLY: AI agent ------------------------------------------------
  // Imported dynamically, so with FEATURE_AI_AGENT=false (publish edition)
  // neither the agent module nor the Claude SDK is ever loaded.
  if (config.features.aiAgent) {
    const { default: agentRoutes } = await import('../modules/agent/agent.routes.js');
    router.use('/agent', agentRoutes);
  }
  // ---- /DEMO ONLY ---------------------------------------------------------

  return router;
}
