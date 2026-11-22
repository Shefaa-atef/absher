import * as profiles from './profiles.service.js';

export async function getMe(req, res) {
  res.json({ profile: await profiles.getProfile(req.user.id) });
}

export async function updateMe(req, res) {
  res.json({ profile: await profiles.updateProfile(req.user.id, req.body ?? {}) });
}
