import React, { useState, useEffect } from 'react';
import { Heading, RecordPage, field, selectField, refField, useData, Notice, Metric, ProfileForm, PasswordForm } from '../../shared/ui';
import { api, money, today } from '../../shared/api';

const temp = (n, user) => (n == null ? '—' : `${(user.settings.temperatureUnit === 'F' ? n * 1.8 + 32 : n).toFixed(1)} °${user.settings.temperatureUnit}`);

function Crops() {
  return (
    <RecordPage
      title="Crops"
      subtitle="Track growth stages and planting / harvest dates."
      path="/crops"
      fields={[
        refField('fieldId', 'Field', '/fields'),
        field('name', 'Crop name'),
        field('variety', 'Variety'),
        field('plantingDate', 'Planting date', 'date'),
        field('harvestDate', 'Expected harvest', 'date'),
        selectField('stage', 'Growth stage', ['Seedling', 'Vegetative', 'Flowering', 'Harvest Ready']),
        selectField('status', 'Status', ['Active', 'Harvested']),
      ]}
      summary={(rows) => (
        <div className="metrics">
          <Metric label="Active crops" value={rows.filter((r) => r.status === 'Active').length} />
          <Metric label="Harvested crops" value={rows.filter((r) => r.status === 'Harvested').length} />
        </div>
      )}
      extra={(rows) => (
        <section className="panel">
          <h2>Crop calendar</h2>
          {rows
            .flatMap((r) => [
              { key: r._id + 'p', date: r.plantingDate, label: `Plant · ${r.name}` },
              { key: r._id + 'h', date: r.harvestDate, label: `Harvest · ${r.name}` },
            ])
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((x) => (
              <div className="list-row" key={x.key}>
                <b>{x.date}</b>
                <span>{x.label}</span>
              </div>
            ))}
        </section>
      )}
    />
  );
}

export const pages = [
  { path: '/crops', title: 'Crops & calendar', icon: '✳', order: 3, Component: Crops },
];
