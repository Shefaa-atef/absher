import { Router } from 'express';
import { config } from '../../config/index.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    app: config.appName,
    edition: config.edition,
    features: config.features,
  });
});

export default router;
