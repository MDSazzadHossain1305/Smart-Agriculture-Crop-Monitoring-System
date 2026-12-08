import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    email: { type: String, unique: true, required: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    farmName: { type: String, trim: true, required: true, default: 'My farm', maxlength: 120 },
    location: { type: String, trim: true, required: true, default: 'Dhaka', maxlength: 120 },
    landSize: { type: Number, min: 0, default: 0 },
    demo: { type: Boolean, default: false },
    settings: {
      notifications: { type: Boolean, default: true },
      notifySoil: { type: Boolean, default: true },
      notifyWeather: { type: Boolean, default: true },
      notifyIrrigation: { type: Boolean, default: true },
      notifyHarvest: { type: Boolean, default: true },
      areaUnit: { type: String, enum: ['acre', 'hectare'], default: 'acre' },
      temperatureUnit: { type: String, enum: ['C', 'F'], default: 'C' },
      moistureMin: { type: Number, min: 0, max: 100, default: 30 },
      moistureMax: { type: Number, min: 0, max: 100, default: 75 },
      temperatureMin: { type: Number, min: -50, max: 80, default: 10 },
      temperatureMax: { type: Number, min: -50, max: 80, default: 40 },
      phMin: { type: Number, min: 0, max: 14, default: 5.5 },
      phMax: { type: Number, min: 0, max: 14, default: 7.5 },
      humidityMin: { type: Number, min: 0, max: 100, default: 30 },
      humidityMax: { type: Number, min: 0, max: 100, default: 90 },
    },
  },
  { timestamps: true }
);
export const User = mongoose.model('User', schema);
export function publicUser(user) {
  const data = user.toObject();
  delete data.passwordHash;
  return data;
}
