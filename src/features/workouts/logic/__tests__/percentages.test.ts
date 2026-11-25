import { percentTable, repMaxTable, repsAt, roundTo } from '../percentages';

describe('percentages', () => {
  it('rounds to the step', () => {
    expect(roundTo(81.2, 2.5)).toBe(80);
    expect(roundTo(83.8, 2.5)).toBe(85);
  });
  it('reps at a weight (inverse Epley)', () => {
    expect(repsAt(100, 100)).toBe(1);
    expect(repsAt(133.3, 100)).toBe(10);
    expect(repsAt(0, 50)).toBe(0);
  });
  it('percent table 100 → 50', () => {
    const rows = percentTable(100, 2.5);
    expect(rows).toHaveLength(11);
    expect(rows[0]).toEqual({ pct: 100, weight: 100, reps: 1 });
    expect(rows[10].pct).toBe(50);
    expect(rows[10].weight).toBe(50);
    expect(rows[4]).toEqual({ pct: 80, weight: 80, reps: 8 });
  });
  it('empty without a 1RM', () => expect(percentTable(0, 2.5)).toEqual([]));
  it('rep max table', () => {
    const t = repMaxTable(100, 0.5);
    expect(t[0]).toEqual({ reps: 1, weight: 100 });
    expect(t[9].weight).toBe(75);
  });
});
