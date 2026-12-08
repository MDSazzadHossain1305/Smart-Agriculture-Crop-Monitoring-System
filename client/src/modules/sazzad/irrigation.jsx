import React, { useState } from 'react';
import { Heading, RecordPage, field, selectField, refField, ProfileForm, PasswordForm, useData, Metric, Bars, group, Notice } from '../../shared/ui';
import { money } from '../../shared/api';

const fieldRef = () => refField('fieldId', 'Field', '/fields');
const cropRef = (optional = false) => refField('cropId', 'Crop', '/crops', optional);
const notes = () => field('notes', 'Notes', 'textarea', { optional: true });
const date = () => field('date', 'Date', 'date');
const n = (key, label) => field(key, label, 'number', { min: 0 });

function Irrigation({ user }) {
  const soil = useData('/soil');
  const weather = useData('/weather');
  const fields = useData('/fields');
  const [selected, setSelected] = useState('');
  const latest = (soil.data || [])
    .filter((r) => r.fieldId === selected)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const next = weather.data?.forecast?.[0];
  const advice =
    !latest || !next
      ? 'Select a field with soil readings and fetch weather to get an advisory.'
      : latest.moisture < user.settings.moistureMin && next.rain < 5
        ? 'Low moisture and little rain forecast. Inspect the field and consider irrigation.'
        : next.rain >= 5
          ? 'Rain is forecast. Inspect the field before watering.'
          : 'No urgent watering suggestion from these readings.';
  return (
    <>
      <Notice error={soil.error || weather.error} />
      <div className="panel">
        <h2>Irrigation advisory</h2>
        <label>
          Choose field
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">Select field</option>
            {(fields.data || []).map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
          </select>
        </label>
        <p>{advice}</p>
        <small>General rule of thumb only; not an automatic irrigation controller.</small>
      </div>
      <RecordPage
        title="Irrigation"
        subtitle="Plan irrigation and record actual water use."
        path="/irrigation"
        fields={[fieldRef(), date(), field('time', 'Time', 'time'), n('waterLitres', 'Water (litres)'), selectField('status', 'Status', ['Planned', 'Completed']), notes()]}
      />
      <RecordPage
        title="Fertilizer & pesticide"
        subtitle="Track farm input applications."
        path="/treatments"
        fields={[fieldRef(), selectField('type', 'Type', ['Fertilizer', 'Pesticide']), field('product', 'Product'), n('quantity', 'Quantity'), field('unit', 'Unit'), date(), notes()]}
      />
    </>
  );
}

export const pages = [
  { path: '/irrigation', title: 'Irrigation & inputs', icon: '≈', order: 7, Component: Irrigation },
];
