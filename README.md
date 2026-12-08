# Krishi360 — Smart Agriculture and Crop Monitoring System

SE331 · Group 04 · Lab Section D1 · Daffodil International University

React + Vite + Tailwind CSS, Express, Mongoose, MongoDB Atlas, JWT and bcryptjs.
OpenWeatherMap One Call 3.0 is optional; Open-Meteo is used for non-commercial academic demos when no key is set.

## Run locally (Node.js 22 LTS, PowerShell)

1. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.
2. In `server/.env` set `MONGODB_URI` and a `JWT_SECRET` of at least 32 characters.
3. Terminal 1: `cd server`, `npm install`, `npm run dev` (API on http://localhost:5000).
4. Terminal 2: `cd client`, `npm install`, `npm run dev` (app on http://localhost:5173).

Never commit `.env` files.

## Member ownership

- Sazzad Hossain (241-35-305): shared foundation, authentication and farm profile, activity log, irrigation and inputs, yield.
- Raiba Rahman Opshori (241-35-213): fields, soil, crop health and alerts, expenses and profit.
- Ajassum Rubaiya Arin (241-35-286): crops, weather, dashboard, settings.

Workflow: Sazzad pushes the foundation to `main`; Raiba (`raiba-module`) and Arin (`arin-module`) each add only their own `modules/<name>/` feature files through pull requests, one commit per feature.
