import React, { useState, useEffect } from 'react';
import { Heading, RecordPage, field, selectField, refField, useData, Notice, Metric, ProfileForm, PasswordForm } from '../../shared/ui';
import { api, money, today } from '../../shared/api';

const temp = (n, user) => (n == null ? '—' : `${(user.settings.temperatureUnit === 'F' ? n * 1.8 + 32 : n).toFixed(1)} °${user.settings.temperatureUnit}`);

function Dashboard({ user }) {
  const d = useData('/dashboard');
  const w = useData('/weather');
  const x = d.data;
  return (
    <>
      <Heading title={`Good day, ${user.name}`} subtitle="Your farm at a glance." />
      <Notice error={d.error || w.error} />
      {x && (
        <>
          <div className="metrics">
            <Metric label="Fields" value={x.fields.length} />
            <Metric label="Active crops" value={x.crops.length} />
            <Metric label="Irrigation planned" value={x.irrigation.length} />
            <Metric label="Open health reports" value={x.health.length} />
            <Metric label="Harvest recorded" value={`${x.yields.reduce((a, r) => a + r.kg, 0)} kg`} />
            <Metric label="Net profit" value={money(x.finance.reduce((a, r) => a + r.amount * (r.type === 'Income' ? 1 : -1), 0))} />
          </div>
          <div className="grid2">
            <section className="panel">
              <h2>Fields & current crops</h2>
              {x.fields.map((f) => (
                <div className="list-row" key={f._id}>
                  <b>{f.name}</b>
                  <span>{x.crops.filter((c) => c.fieldId === f._id).map((c) => `${c.name} · ${c.stage}`).join(', ') || 'No active crops'}</span>
                </div>
              ))}
            </section>
            <section className="panel">
              <h2>Today's weather</h2>
              {w.data ? (
                <>
                  <h1>{temp(w.data.current.temperature, user)}</h1>
                  <p>Humidity {w.data.current.humidity}% · wind {w.data.current.wind.toFixed(1)} km/h</p>
                  <small>{w.data.source}</small>
                </>
              ) : (
                <p className="muted">Weather unavailable or loading.</p>
              )}
            </section>
            <section className="panel">
              <h2>Latest soil readings</h2>
              {x.soil
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
                .filter((r, i, rows) => rows.findIndex((z) => z.fieldId === r.fieldId) === i)
                .slice(0, 8)
                .map((r) => (
                  <p className="list-row" key={r._id}>
                    {x.fields.find((f) => f._id === r.fieldId)?.name || 'Field'}
                    <b>{r.moisture}% moisture · pH {r.ph}</b>
                  </p>
                ))}
            </section>
            <section className="panel">
              <h2>Upcoming irrigation</h2>
              {x.irrigation
                .filter((r) => r.date >= today())
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 5)
                .map((r) => (
                  <div className="list-row" key={r._id}>
                    {r.date} · {r.time}
                    <b>{x.fields.find((f) => f._id === r.fieldId)?.name}</b>
                  </div>
                ))}
            </section>
            <section className="panel">
              <h2>Open crop health alerts</h2>
              {x.health.slice(0, 5).map((r) => (
                <div className="list-row" key={r._id}>
                  {r.description}
                  <b className="warning">{r.severity}</b>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  );
}

export const pages = [
  { path: '/dashboard', title: 'Dashboard', icon: '⌂', order: 1, Component: Dashboard },
];
