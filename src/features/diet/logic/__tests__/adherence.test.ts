import { weekAdherence } from '../adherence';

const m = (calories: number, protein_g: number) => ({ calories, protein_g, carbs_g: 0, fat_g: 0, fiber_g: null, sugar_g: null });

describe('weekAdherence', () => {
  it('counts calories, protein and both per logged day', () => {
    const byDay = new Map([
      ['d1', m(2000, 150)],
      ['d2', m(2600, 150)],
      ['d3', m(2000, 100)],
      ['d4', m(500, 20)],
    ]);
    const a = weekAdherence(byDay, ['d1', 'd2', 'd3', 'd4', 'd5'], { calories: 2000, protein_g: 150 }, 0.1, new Set(['d4']));
    expect(a).toMatchObject({ logged: 3, calories: 2, protein: 2, both: 1 });
    expect(a.days).toEqual([{ calories: true, protein: true }, { calories: false, protein: true }, { calories: true, protein: false }, null, null]);
  });
  it('protein at 90 % counts', () => expect(weekAdherence(new Map([['d', m(2000, 135)]]), ['d'], { calories: 2000, protein_g: 150 }, 0.1).protein).toBe(1));
});
