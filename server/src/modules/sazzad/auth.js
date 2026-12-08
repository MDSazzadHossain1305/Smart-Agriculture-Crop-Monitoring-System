// Feature: Authentication & Farm Profile (Sazzad)
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User, publicUser } from '../../shared/user.js';
import { auth, sign, fail } from '../../shared/core.js';

const emailOf = (x) => String(x ?? '').trim().toLowerCase();
const validPassword = (p) => typeof p === 'string' && p.length >= 8 && Buffer.byteLength(p) <= 72;
const session = (res, u) => res.json({ token: sign(u), user: publicUser(u) });

export function mount(app) {
  const r = Router();
  const limited = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });

  r.post('/register', limited, async (req, res) => {
    const email = emailOf(req.body.email);
    const { password, name } = req.body;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !validPassword(password) || typeof name !== 'string' || !name.trim())
      throw fail(400, 'Enter a name, any valid-format email and password (8+ characters, max 72 bytes). No verification required.');
    if (email.endsWith('@demo.invalid')) throw fail(400, 'Use a different email');
    const user = await User.create({ email, name, passwordHash: await bcrypt.hash(password, 12) });
    session(res, user);
  });

  r.post('/login', limited, async (req, res) => {
    const u = await User.findOne({ email: emailOf(req.body.email), demo: false }).select('+passwordHash');
    if (!u || !validPassword(req.body.password) || !(await bcrypt.compare(req.body.password, u.passwordHash)))
      throw fail(401, 'Incorrect email or password');
    session(res, u);
  });

  r.get('/me', auth, async (req, res) => {
    const u = await User.findById(req.userId);
    if (!u) throw fail(401, 'Account not found');
    res.json(publicUser(u));
  });

  r.put('/profile', auth, async (req, res) => {
    const u = await User.findById(req.userId);
    if (!u) throw fail(401, 'Account not found');
    for (const k of ['name', 'farmName', 'location', 'landSize']) if (Object.hasOwn(req.body, k)) u[k] = req.body[k];
    await u.save();
    res.json(publicUser(u));
  });

  r.put('/password', auth, limited, async (req, res) => {
    const u = await User.findById(req.userId).select('+passwordHash');
    const { currentPassword, newPassword } = req.body;
    if (!u || u.demo || !validPassword(currentPassword) || !(await bcrypt.compare(currentPassword, u.passwordHash)))
      throw fail(400, 'Current password is incorrect or demo account');
    if (!validPassword(newPassword)) throw fail(400, 'Use 8+ characters, max 72 bytes');
    u.passwordHash = await bcrypt.hash(newPassword, 12);
    await u.save();
    res.json({ ok: true });
  });

  app.use('/api/auth', r);
}
