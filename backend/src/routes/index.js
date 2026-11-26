import { Router } from 'express';
import healthRoutes from '../modules/health/health.routes.js';
import profilesRoutes from '../modules/profiles/profiles.routes.js';
import billsRoutes from '../modules/bills/bills.routes.js';
import swipesRoutes from '../modules/swipes/swipes.routes.js';
import paymentsRoutes from '../modules/payments/payments.routes.js';
import reportsRoutes from '../modules/reports/reports.routes.js';
import notificationsRoutes from '../modules/notifications/notifications.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';

// Mounted at /api in app.js
export function buildApiRouter() {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/profiles', profilesRoutes);
  router.use('/bills', billsRoutes);
  router.use('/swipes', swipesRoutes);
  router.use('/payments', paymentsRoutes);
  router.use('/reports', reportsRoutes);
  router.use('/notifications', notificationsRoutes);
  router.use('/admin', adminRoutes);

  return router;
}
