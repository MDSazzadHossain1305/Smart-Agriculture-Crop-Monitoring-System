// Feature: Farm Activity Log (Sazzad)
import { auth, model, crud, date, text, num, choice, ref, consistentCrop } from '../../shared/core.js';

const Activity = model('Activity', {
  fieldId: ref('Field'),
  cropId: ref('Crop', false),
  type: choice('Sowing', 'Weeding', 'Spraying', 'Harvesting', 'Other'),
  date,
  cost: num(),
  notes: text(false, 1000),
  tags: text(false),
});

export function mount(app) {
  app.use('/api/activities', auth, crud(Activity, { refs: { fieldId: 'Field', cropId: 'Crop' }, validate: consistentCrop }));
}
