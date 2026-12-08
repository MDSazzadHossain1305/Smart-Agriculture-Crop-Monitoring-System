// Feature: Settings & Preferences (Arin)
import { Router } from 'express';
import { auth, fail } from '../../shared/core.js';
import { User, publicUser } from '../../shared/user.js';

export function mount(app) {
  const settings = Router();
  settings.get('/', async (req, res) => {
    const u = await User.findById(req.userId);
    if (!u) throw fail(401, 'Account not found');
    res.json(u.settings);
  });
  settings.put('/', async (req, res) => {
    const u = await User.findById(req.userId);
    if (!u) throw fail(401, 'Account not found');
    for (const k of Object.keys(u.settings.toObject())) if (Object.hasOwn(req.body, k)) u.settings[k] = req.body[k];
    for (const k of ['moisture', 'temperature', 'ph', 'humidity']) if (u.settings[k + 'Min'] > u.settings[k + 'Max']) throw fail(400, `Invalid ${k} range`);
    await u.save();
    res.json(publicUser(u).settings);
  });
  app.use('/api/settings', auth, settings);
}
