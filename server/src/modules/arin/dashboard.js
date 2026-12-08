// Feature: Farm Dashboard (Arin)
import mongoose from 'mongoose';
import { auth } from '../../shared/core.js';

export function mount(app) {
  // Reads whichever models exist, so the dashboard works even before every module is merged.
  app.get('/api/dashboard', auth, async (req, res) => {
    const userId = req.userId;
    const read = async (name, filter = {}, limit = 1000) =>
      mongoose.models[name] ? mongoose.model(name).find({ userId, ...filter }).sort({ createdAt: -1 }).limit(limit) : [];
    const [fields, crops, soil, irrigation, health, yields, finance, latestWeather] = await Promise.all([
      read('Field'),
      read('Crop', { status: 'Active' }),
      read('Soil', {}, 100),
      read('Irrigation', { status: 'Planned' }),
      read('Health', { status: 'Open' }),
      read('Yield'),
      read('Finance'),
      read('WeatherRecord', {}, 1),
    ]);
    res.json({ fields, crops, soil, irrigation, health, yields, finance, weather: latestWeather[0] || null });
  });
}
