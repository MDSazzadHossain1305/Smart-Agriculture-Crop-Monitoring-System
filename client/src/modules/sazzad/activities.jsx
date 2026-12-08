import React, { useState } from 'react';
import { Heading, RecordPage, field, selectField, refField, ProfileForm, PasswordForm, useData, Metric, Bars, group, Notice } from '../../shared/ui';
import { money } from '../../shared/api';

const fieldRef = () => refField('fieldId', 'Field', '/fields');
const cropRef = (optional = false) => refField('cropId', 'Crop', '/crops', optional);
const notes = () => field('notes', 'Notes', 'textarea', { optional: true });
const date = () => field('date', 'Date', 'date');
const n = (key, label) => field(key, label, 'number', { min: 0 });

function Activities() {
  return (
    <RecordPage
      title="Farm activity log"
      subtitle="Record work, costs and field history."
      path="/activities"
      fields={[
        fieldRef(),
        cropRef(true),
        selectField('type', 'Activity', ['Sowing', 'Weeding', 'Spraying', 'Harvesting', 'Other']),
        date(),
        n('cost', 'Cost (৳)'),
        field('tags', 'Tags', 'text', { optional: true }),
        notes(),
      ]}
      summary={(rows) => (
        <div className="metrics">
          <Metric label="Activities" value={rows.length} />
          <Metric label="Recorded cost" value={money(rows.reduce((a, r) => a + r.cost, 0))} />
        </div>
      )}
    />
  );
}

export const pages = [
  { path: '/activities', title: 'Activity log', icon: '▤', order: 4, Component: Activities },
];
