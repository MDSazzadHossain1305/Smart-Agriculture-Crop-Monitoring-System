import React, { useState, useEffect } from 'react';
import { Heading, RecordPage, field, selectField, refField, useData, Notice, Metric, ProfileForm, PasswordForm } from '../../shared/ui';
import { api, money, today } from '../../shared/api';

const temp = (n, user) => (n == null ? '—' : `${(user.settings.temperatureUnit === 'F' ? n * 1.8 + 32 : n).toFixed(1)} °${user.settings.temperatureUnit}`);

function Weather({ user }) {
  const w = useData('/weather');
  const history = useData('/weather/history');
  const data = w.data;
  return (
    <>
      <Heading title="Weather" subtitle={`Current conditions and 7-day outlook · ${user.location}`}>
        <button onClick={async () => { await w.reload(); await history.reload(); }}>Refresh</button>
      </Heading>
      <Notice error={w.error || history.error} />
      {w.loading && <p>Loading forecast…</p>}
      {data && (
        <>
          <p className="muted">Source: {data.source} · Observed {new Date(data.createdAt).toLocaleString()}</p>
          <div className="metrics">
            <Metric label="Temperature" value={temp(data.current.temperature, user)} />
            <Metric label="Humidity" value={`${data.current.humidity}%`} />
            <Metric label="Wind" value={`${data.current.wind.toFixed(1)} km/h`} />
            <Metric label="Recent precipitation" value={`${data.current.rain} mm`} />
          </div>
          <section className="panel">
            <h2>Seven-day forecast</h2>
            <div className="forecast">
              {data.forecast.map((x) => (
                <div key={x.date}>
                  <b>{x.date}</b>
                  <span>{temp(x.temperature, user)}</span>
                  <small>Rain {x.rain} mm</small>
                  <small>Wind {x.wind.toFixed(1)} km/h</small>
                  <small>Humidity {x.humidity ?? '—'}%</small>
                  {x.storm && <small className="warning">Storm possible</small>}
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <h2>Weather warnings</h2>
            {data.warnings.length ? data.warnings.map((x) => <p className="warning" key={x}>{x}</p>) : <p>No warnings from configured forecast thresholds.</p>}
            <small>Advisory estimates; consult official Bangladesh weather warnings.</small>
          </section>
        </>
      )}
      <section className="panel">
        <h2>Saved weather observations</h2>
        {(history.data || []).map((x) => (
          <div className="list-row" key={x._id}>
            <span>{x.location} · {new Date(x.createdAt).toLocaleString()}</span>
            <b>{temp(x.current.temperature, user)}</b>
          </div>
        ))}
      </section>
    </>
  );
}

export const pages = [
  { path: '/weather', title: 'Weather', icon: '☀', order: 6, Component: Weather },
];
