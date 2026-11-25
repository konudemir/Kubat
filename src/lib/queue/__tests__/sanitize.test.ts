import { stripDroppedColumns } from '../sanitize';

describe('stripDroppedColumns', () => {
  it('removes micros from meal item rows (old queued writes)', () => {
    const rows = stripDroppedColumns('meal_entry_items', [{ id: 'a', calories: 100, micros: { sodium_mg: 4 } }]);
    expect(rows).toEqual([{ id: 'a', calories: 100 }]);
    expect(stripDroppedColumns('saved_meal_items', [{ id: 'b', micros: null }])).toEqual([{ id: 'b' }]);
  });
  it('leaves other tables untouched', () => {
    const rows = [{ id: 'c', micros: 1 }];
    expect(stripDroppedColumns('foods', rows)).toBe(rows);
  });
});
