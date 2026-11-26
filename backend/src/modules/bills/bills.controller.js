import * as bills from './bills.service.js';

export async function feed(req, res) {
  res.json({ bills: await bills.getFeed(req.user?.id ?? null) });
}

export async function mine(req, res) {
  res.json({ bills: await bills.listMine(req.user.id) });
}

export async function getById(req, res) {
  res.json({ bill: await bills.getById(req.params.id, req.user?.id ?? null) });
}

export async function create(req, res) {
  res.status(201).json({ bill: await bills.create(req.user.id, req.body ?? {}) });
}

export async function update(req, res) {
  res.json({ bill: await bills.update(req.user.id, req.params.id, req.body ?? {}) });
}

export async function proofUploadUrl(req, res) {
  res.json(await bills.createProofUploadUrl(req.user.id));
}
