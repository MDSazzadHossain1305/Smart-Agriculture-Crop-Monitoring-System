import 'dotenv/config';
import { existsSync, readdirSync } from 'node:fs';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fail } from './shared/core.js';
import { User } from './shared/user.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((x) => x.trim());
app.use(cors({ origin(origin, cb) { cb(null, !origin || origins.includes(origin)); } }));
app.use(express.json({ limit: '2mb' }));
app.use(rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: true, legacyHeaders: false }));
app.get('/api/health', (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 }));

// Every feature file at modules/<member>/<feature>.js is loaded automatically,
// so the server runs with whichever features have been committed so far.
const modulesDir = new URL('./modules/', import.meta.url);
for (const member of ['sazzad', 'raiba', 'arin']) {
  const dir = new URL(`${member}/`, modulesDir);
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
  if (!files.length) console.log(`${member}: no features installed yet`);
  for (const file of files) {
    const feature = await import(new URL(file, dir).href);
    feature.mount(app);
    console.log(`${member}: ${file.replace('.js', '')} loaded`);
  }
}

app.use('/api', (_req, _res, next) => next(fail(404, 'API not found')));
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 11000 ? 409 : ['ValidationError', 'CastError', 'StrictModeError'].includes(err.name) ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? 'Server could not complete the request' : err.code === 11000 ? 'That value is already registered' : err.message,
  });
});

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  throw Error('Set MONGODB_URI and a JWT_SECRET of at least 32 characters in server/.env');
await mongoose.connect(process.env.MONGODB_URI);
await User.init();
app.listen(process.env.PORT || 5000, () => console.log('Krishi360 API running'));
