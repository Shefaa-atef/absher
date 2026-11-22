import * as payments from './payments.service.js';

export async function start(req, res) {
  const { billId, amountCents } = req.body ?? {};
  res.status(201).json(await payments.startPayment(req.user.id, billId, amountCents));
}

export async function mine(req, res) {
  res.json({ payments: await payments.listMine(req.user.id) });
}
