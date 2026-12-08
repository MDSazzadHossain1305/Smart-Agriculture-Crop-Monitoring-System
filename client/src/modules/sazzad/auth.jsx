import React, { useState } from 'react';
import { Heading, RecordPage, field, selectField, refField, ProfileForm, PasswordForm, useData, Metric, Bars, group, Notice } from '../../shared/ui';
import { money } from '../../shared/api';

const fieldRef = () => refField('fieldId', 'Field', '/fields');
const cropRef = (optional = false) => refField('cropId', 'Crop', '/crops', optional);
const notes = () => field('notes', 'Notes', 'textarea', { optional: true });
const date = () => field('date', 'Date', 'date');
const n = (key, label) => field(key, label, 'number', { min: 0 });

function Profile(props) {
  return (
    <>
      <Heading title="Farm profile" subtitle="Manage your account and farm identity." />
      <ProfileForm {...props} />
      <PasswordForm user={props.user} />
    </>
  );
}

export const pages = [
  { path: '/profile', title: 'Farm profile', icon: '◉', order: 12, Component: Profile },
];
