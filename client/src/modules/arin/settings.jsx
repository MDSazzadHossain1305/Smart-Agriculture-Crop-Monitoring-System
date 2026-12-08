import React, { useState, useEffect } from 'react';
import { Heading, RecordPage, field, selectField, refField, useData, Notice, Metric, ProfileForm, PasswordForm } from '../../shared/ui';
import { api, money, today } from '../../shared/api';

const temp = (n, user) => (n == null ? '—' : `${(user.settings.temperatureUnit === 'F' ? n * 1.8 + 32 : n).toFixed(1)} °${user.settings.temperatureUnit}`);

function Settings({ user, onUser }) {
  const s = useData('/settings');
  const [draft, setDraft] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (s.data) setDraft(s.data);
  }, [s.data]);
  return (
    <>
      <Heading title="Settings" subtitle="Personalize measurement units, alerts and soil safety limits." />
      <Notice error={s.error || err} />
      {draft && (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr('');
            setMsg('');
            try {
              const data = await api('/settings', 'PUT', draft);
              setDraft(data);
              onUser({ ...user, settings: data });
              setMsg('Preferences saved');
            } catch (e) {
              setErr(e.message);
            }
          }}
        >
          <h2>Preferences</h2>
          {msg && <p role="status">{msg}</p>}
          {[
            ['notifications', 'Enable notifications'],
            ['notifySoil', 'Soil warnings'],
            ['notifyWeather', 'Weather warnings'],
            ['notifyIrrigation', 'Irrigation reminders'],
            ['notifyHarvest', 'Harvest reminders'],
          ].map(([k, label]) => (
            <label className="list-row" key={k}>
              {label}
              <input style={{ width: 'auto' }} type="checkbox" checked={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.checked })} />
            </label>
          ))}
          <div className="form-grid">
            <label>
              Display land area
              <select value={draft.areaUnit} onChange={(e) => setDraft({ ...draft, areaUnit: e.target.value })}>
                <option>acre</option>
                <option>hectare</option>
              </select>
            </label>
            <label>
              Display temperature
              <select value={draft.temperatureUnit} onChange={(e) => setDraft({ ...draft, temperatureUnit: e.target.value })}>
                <option>C</option>
                <option>F</option>
              </select>
            </label>
            {[['moisture', 'Moisture (%)'], ['temperature', 'Soil temperature (°C)'], ['ph', 'pH'], ['humidity', 'Humidity (%)']].flatMap(([key, label]) =>
              ['Min', 'Max'].map((suffix) => (
                <label key={key + suffix}>
                  {label} {suffix}
                  <input required type="number" step="any" value={draft[key + suffix]} onChange={(e) => setDraft({ ...draft, [key + suffix]: Number(e.target.value) })} />
                </label>
              ))
            )}
          </div>
          <button className="primary">Save preferences</button>
        </form>
      )}
      <ProfileForm user={user} onUser={onUser} />
      <PasswordForm user={user} />
    </>
  );
}

export const pages = [
  { path: '/settings', title: 'Settings', icon: '⚙', order: 11, Component: Settings },
];
