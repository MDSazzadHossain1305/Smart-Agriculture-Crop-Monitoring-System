// Feature: Field Management (Raiba)
import { auth, model, crud, text, num, choice, preventDelete } from '../../shared/core.js';

const Field = model('Field', {
  name: text(),
  area: num(),
  location: text(),
  soilType: text(),
  status: choice('Active', 'Fallow', 'Under Preparation'),
});

export function mount(app) {
  app.use(
    '/api/fields',
    auth,
    crud(Field, {
      beforeDelete: (row, id) =>
        preventDelete(row, id, [['Crop', 'fieldId'], ['Activity', 'fieldId'], ['Irrigation', 'fieldId'], ['Treatment', 'fieldId'], ['Soil', 'fieldId'], ['Health', 'fieldId'], ['Yield', 'fieldId']]),
    })
  );
}
