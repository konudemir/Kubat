import { stripDroppedColumns } from '../sanitize';

describe('stripDroppedColumns', () => {
  it('removes micros from meal item rows (old queued writes)', () => {
    const rows = stripDroppedColumns('meal_entry_items', [{ id: 'a', calories: 100, micros: { sodium_mg: 4 } }]);
    expect(rows).toEqual([{ id: 'a', calories: 100 }]);
    expect(stripDroppedColumns('saved_meal_items', [{ id: 'b', micros: null }])).toEqual([{ id: 'b' }]);
  });
  it('stops sending the unused note columns', () => {
    expect(stripDroppedColumns('weigh_ins', [{ id: 'w', weight_kg: 80, note: null }])).toEqual([{ id: 'w', weight_kg: 80 }]);
    expect(stripDroppedColumns('body_measurements', [{ id: 'm', note: 'x' }])).toEqual([{ id: 'm' }]);
  });
  it('leaves other tables untouched', () => {
    const rows = [{ id: 'c', micros: 1 }];
    expect(stripDroppedColumns('foods', rows)).toBe(rows);
  });
});
