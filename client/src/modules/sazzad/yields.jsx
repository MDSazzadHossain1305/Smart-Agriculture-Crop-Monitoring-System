import React, { useState } from 'react';
import { Heading, RecordPage, field, selectField, refField, ProfileForm, PasswordForm, useData, Metric, Bars, group, Notice } from '../../shared/ui';
import { money } from '../../shared/api';

const fieldRef = () => refField('fieldId', 'Field', '/fields');
const cropRef = (optional = false) => refField('cropId', 'Crop', '/crops', optional);
const notes = () => field('notes', 'Notes', 'textarea', { optional: true });
const date = () => field('date', 'Date', 'date');
const n = (key, label) => field(key, label, 'number', { min: 0 });

function Yields() {
  const nameOf = (list, id) => (list || []).find((x) => x._id === id)?.name;
  return (
    <RecordPage
      title="Yield & production"
      subtitle="Compare harvest output by crop, field and season."
      path="/yields"
      fields={[fieldRef(), cropRef(), date(), field('season', 'Season'), n('kg', 'Harvest (kg)')]}
      summary={(rows, refs) => (
        <>
          <div className="metrics">
            <Metric label="Total harvest" value={`${rows.reduce((a, r) => a + r.kg, 0).toFixed(1)} kg`} />
            <Metric label="Harvest records" value={rows.length} />
          </div>
          <div className="grid2">
            <Bars title="By season" values={group(rows, (r) => r.season, (r) => r.kg)} format={(x) => x + ' kg'} />
            <Bars title="By crop" values={group(rows, (r) => nameOf(refs['/crops'], r.cropId), (r) => r.kg)} format={(x) => x + ' kg'} />
            <Bars title="By field" values={group(rows, (r) => nameOf(refs['/fields'], r.fieldId), (r) => r.kg)} format={(x) => x + ' kg'} />
          </div>
        </>
      )}
    />
  );
}

export const pages = [
  { path: '/yields', title: 'Yield analytics', icon: '▥', order: 9, Component: Yields },
];
