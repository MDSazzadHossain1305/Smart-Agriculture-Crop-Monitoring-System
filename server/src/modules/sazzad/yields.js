// Feature: Yield & Production Analytics (Sazzad)
import { auth, model, crud, date, text, num, ref, consistentCrop } from '../../shared/core.js';

const Yield = model('Yield', { fieldId: ref('Field'), cropId: ref('Crop'), date, season: text(), kg: num() });

export function mount(app) {
  app.use('/api/yields', auth, crud(Yield, { refs: { fieldId: 'Field', cropId: 'Crop' }, validate: consistentCrop }));
}
