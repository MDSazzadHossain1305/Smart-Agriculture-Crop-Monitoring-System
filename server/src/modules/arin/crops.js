// Feature: Crop Management (Arin)
import { auth, model, crud, date, text, choice, ref, preventDelete, fail } from '../../shared/core.js';

const Crop = model('Crop', {
  fieldId: ref('Field'),
  name: text(),
  variety: text(),
  plantingDate: date,
  harvestDate: date,
  stage: choice('Seedling', 'Vegetative', 'Flowering', 'Harvest Ready'),
  status: choice('Active', 'Harvested'),
});
export function mount(app) {
  app.use(
    '/api/crops',
    auth,
    crud(Crop, {
      refs: { fieldId: 'Field' },
      validate: async (d) => {
        if (d.harvestDate < d.plantingDate) throw fail(400, 'Harvest date must follow planting date');
      },
      beforeDelete: (row, id) => preventDelete(row, id, [['Activity', 'cropId'], ['Health', 'cropId'], ['Yield', 'cropId'], ['Finance', 'cropId']]),
    })
  );
}
