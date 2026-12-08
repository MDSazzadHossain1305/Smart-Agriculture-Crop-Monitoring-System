import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
const { Schema } = mongoose;

export const fail = (status, message) => Object.assign(new Error(message), { status });
export const date = {
  type: String,
  required: true,
  match: /^\d{4}-\d{2}-\d{2}$/,
  validate: (v) => {
    const d = new Date(v + 'T00:00:00Z');
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === v;
  },
};
export const text = (required = true, maxlength = 250) => ({ type: String, trim: true, required, maxlength });
export const num = (min = 0, max = 1e12, required = true) => ({ type: Number, min, max, required });
export const choice = (...values) => ({ type: String, enum: values, required: true });
export const ref = (model, required = true) => ({ type: Schema.Types.ObjectId, ref: model, required });

export function model(name, fields) {
  const schema = new Schema(
    { userId: { type: Schema.Types.ObjectId, required: true, index: true }, ...fields },
    { timestamps: true, strict: 'throw' }
  );
  schema.index({ userId: 1, createdAt: -1 }); // FIX: was {userId,createdAt:-1} (undefined variable)
  return mongoose.models[name] || mongoose.model(name, schema);
}

export function auth(req, res, next) {
  try {
    const token = req.get('Authorization')?.replace(/^Bearer /, '');
    if (!token) throw Error();
    req.userId = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub;
    if (!mongoose.isValidObjectId(req.userId)) throw Error();
    next();
  } catch {
    next(fail(401, 'Please sign in again.'));
  }
}

export function sign(user) {
  return jwt.sign({}, process.env.JWT_SECRET, { subject: String(user._id), expiresIn: '7d', algorithm: 'HS256' });
}

export async function owned(name, id, userId) {
  if (!mongoose.isValidObjectId(id)) throw fail(400, 'Invalid record ID');
  if (!mongoose.models[name]) throw fail(409, `${name} module is not installed yet`);
  const row = await mongoose.model(name).findOne({ _id: id, userId });
  if (!row) throw fail(400, `Select an existing ${name.toLowerCase()} from your farm`);
  return row;
}

export function crud(Model, { refs = {}, validate = async () => {}, beforeDelete = async () => {} } = {}) {
  const r = Router();
  const keys = Object.keys(Model.schema.paths).filter((k) => !['userId', '_id', '__v', 'createdAt', 'updatedAt'].includes(k));

  async function clean(body, userId) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'Expected an object');
    const data = Object.fromEntries(keys.filter((k) => Object.hasOwn(body, k)).map((k) => [k, body[k]]));
    for (const [key, target] of Object.entries(refs)) {
      if (data[key]) await owned(target, data[key], userId);
      else if (data[key] === '') data[key] = null;
    }
    await validate(data, userId);
    return data;
  }

  r.get('/', async (req, res) => res.json(await Model.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(1000)));
  r.post('/', async (req, res) => res.status(201).json(await Model.create({ ...(await clean(req.body, req.userId)), userId: req.userId })));
  r.put('/:id', async (req, res) => {
    const row = await Model.findOne({ _id: req.params.id, userId: req.userId });
    if (!row) throw fail(404, 'Record not found');
    const changes = Object.fromEntries(keys.filter((k) => Object.hasOwn(req.body, k)).map((k) => [k, req.body[k]]));
    const data = await clean({ ...row.toObject(), ...changes }, req.userId);
    if (Model.modelName === 'Crop' && String(data.fieldId) !== String(row.fieldId))
      await preventDelete(row, req.userId, [['Activity', 'cropId'], ['Health', 'cropId'], ['Yield', 'cropId']]);
    row.set(data);
    await row.save();
    res.json(row);
  });
  r.delete('/:id', async (req, res) => {
    const row = await Model.findOne({ _id: req.params.id, userId: req.userId });
    if (!row) throw fail(404, 'Record not found');
    await beforeDelete(row, req.userId);
    await row.deleteOne();
    res.json({ ok: true });
  });
  return r;
}

export async function preventDelete(row, userId, links) {
  for (const [name, key] of links) {
    if (mongoose.models[name] && (await mongoose.model(name).exists({ userId, [key]: row._id })))
      throw fail(409, 'Remove linked records before deleting this item.');
  }
}

export async function consistentCrop(data, userId) {
  if (data.cropId && data.fieldId) {
    const crop = await owned('Crop', data.cropId, userId);
    if (String(crop.fieldId) !== String(data.fieldId)) throw fail(400, 'Crop must belong to the selected field');
  }
}
