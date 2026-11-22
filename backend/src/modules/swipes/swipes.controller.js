import * as swipes from './swipes.service.js';

export async function create(req, res) {
  const { billId, direction } = req.body ?? {};
  res.status(201).json({ swipe: await swipes.recordSwipe(req.user.id, billId, direction) });
}
