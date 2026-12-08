import React, { useState } from 'react';
import { RecordPage, field, selectField, refField, useData, Metric, Bars, group, Notice } from '../../shared/ui';
import { api, money } from '../../shared/api';

const fref = () => refField('fieldId', 'Field', '/fields');
const cref = () => refField('cropId', 'Crop', '/crops', true);
const date = () => field('date', 'Date', 'date');
const n = (key, label, min = 0, max) => field(key, label, 'number', { min, max });

function Fields({ user }) {
  const crops = useData('/crops');
  const factor = user.settings.areaUnit === 'hectare' ? 0.404685642 : 1;
  return (
    <RecordPage
      title="Fields"
      subtitle="Organize land parcels, soil types and crop assignments."
      path="/fields"
      fields={[
        field('name', 'Field name'),
        n('area', 'Area (acres)'),
        field('location', 'Location'),
        field('soilType', 'Soil type'),
        selectField('status', 'Status', ['Active', 'Fallow', 'Under Preparation']),
      ]}
      summary={(rows) => (
        <div className="metrics">
          <Metric label="Fields" value={rows.length} />
          <Metric label={`Total area (${user.settings.areaUnit})`} value={(rows.reduce((a, r) => a + r.area, 0) * factor).toFixed(2)} />
        </div>
      )}
      extra={(rows) => (
        <section className="panel">
          <h2>Field crop assignments</h2>
          <Notice error={crops.error} />
          {rows.map((r) => (
            <p className="list-row" key={r._id}>
              {r.name}
              <span>
                {(crops.data || []).filter((c) => c.fieldId === r._id && c.status === 'Active').map((c) => c.name).join(', ') || 'No active crops'}
              </span>
            </p>
          ))}
          <small>Assign or change a field on the Crops page.</small>
        </section>
      )}
    />
  );
}

export const pages = [
  { path: '/fields', title: 'Fields', icon: '▦', order: 2, Component: Fields },
];
