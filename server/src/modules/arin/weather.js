// Feature: Weather Monitoring (Arin)
import { Router } from 'express';
import mongoose from 'mongoose';
import { auth, model, date, text, fail } from '../../shared/core.js';
import { User } from '../../shared/user.js';

const WeatherRecord = model('WeatherRecord', {
  location: text(),
  date,
  source: text(),
  current: { type: mongoose.Schema.Types.Mixed, required: true },
  forecast: { type: [mongoose.Schema.Types.Mixed], default: [] },
  warnings: [String],
});

async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw fail(502, 'Weather provider unavailable. Check the API key or try again.');
  return r.json();
}

async function fetchWeather(location) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (key) {
    const geo = await getJson(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location)}&limit=1&appid=${encodeURIComponent(key)}`);
    if (!geo.length) throw fail(400, 'Location not found');
    const { lat, lon } = geo[0];
    const d = await getJson(
      `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}&units=metric&exclude=minutely,hourly&appid=${encodeURIComponent(key)}`
    );
    const day = (x) => new Date((x.dt + d.timezone_offset) * 1000).toISOString().slice(0, 10);
    return {
      source: 'OpenWeatherMap One Call 3.0',
      current: { temperature: d.current.temp, humidity: d.current.humidity, wind: d.current.wind_speed * 3.6, rain: d.current.rain?.['1h'] || 0 },
      forecast: d.daily.slice(0, 7).map((x) => ({
        date: day(x),
        temperature: x.temp.max,
        rain: x.rain || 0,
        humidity: x.humidity,
        wind: x.wind_speed * 3.6,
        storm: x.weather?.some((y) => y.id >= 200 && y.id < 300),
      })),
      official: (d.alerts || []).map((x) => x.event),
    };
  }
  // No key set: free Open-Meteo service (non-commercial academic use).
  const g = await getJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location.split(',')[0].trim())}&count=1&language=en&format=json`
  );
  if (!g.results?.length) throw fail(400, 'Location not found');
  const { latitude, longitude } = g.results[0];
  const d = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
      `&daily=temperature_2m_max,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean,weather_code&timezone=auto&forecast_days=7`
  );
  return {
    source: 'Open-Meteo (non-commercial fallback)',
    current: { temperature: d.current.temperature_2m, humidity: d.current.relative_humidity_2m, wind: d.current.wind_speed_10m, rain: d.current.precipitation },
    forecast: d.daily.time.map((day, i) => ({
      date: day,
      temperature: d.daily.temperature_2m_max[i],
      rain: d.daily.precipitation_sum[i],
      wind: d.daily.wind_speed_10m_max[i],
      humidity: d.daily.relative_humidity_2m_mean[i],
      storm: d.daily.weather_code[i] >= 95,
    })),
    official: [],
  };
}

export function mount(app) {
  const weather = Router();
  weather.get('/', async (req, res) => {
    const u = await User.findById(req.userId);
    if (!u) throw fail(401, 'Account not found');
    const location = u.location;
    const cached = await WeatherRecord.findOne({ userId: req.userId, location, createdAt: { $gte: new Date(Date.now() - 30 * 60_000) } }).sort({ createdAt: -1 });
    if (cached) return res.json(cached);
    const d = await fetchWeather(location);
    const warnings = [
      ...new Set([
        ...d.official,
        ...d.forecast.flatMap((x) =>
          [x.temperature >= 38 ? `Extreme heat possible ${x.date}` : '', x.rain >= 50 ? `Heavy rain possible ${x.date}` : '', x.storm ? `Thunderstorm possible ${x.date}` : ''].filter(Boolean)
        ),
      ]),
    ];
    res.json(
      await WeatherRecord.create({
        userId: req.userId,
        location,
        date: new Date().toISOString().slice(0, 10),
        source: d.source,
        current: d.current,
        forecast: d.forecast,
        warnings,
      })
    );
  });
  weather.get('/history', async (req, res) => res.json(await WeatherRecord.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(60)));
  app.use('/api/weather', auth, weather);
}
