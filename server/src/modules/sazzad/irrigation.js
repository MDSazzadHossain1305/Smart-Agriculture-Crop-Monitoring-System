// Feature: Irrigation & Fertilizer Management (Sazzad)
import { auth, model, crud, date, text, num, choice, ref } from '../../shared/core.js';

const Irrigation = model('Irrigation', {
  fieldId: ref('Field'),
  date,
  time: text(),
  waterLitres: num(),
  status: choice('Planned', 'Completed'),
  notes: text(false, 1000),
});
const Treatment = model('Treatment', {
  fieldId: ref('Field'),
  type: choice('Fertilizer', 'Pesticide'),
  product: text(),
  quantity: num(),
  unit: text(),
  date,
  notes: text(false, 1000),
});

export function mount(app) {
  app.use('/api/irrigation', auth, crud(Irrigation, { refs: { fieldId: 'Field' } }));
  app.use('/api/treatments', auth, crud(Treatment, { refs: { fieldId: 'Field' } }));
}
