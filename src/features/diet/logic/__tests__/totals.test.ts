import { isOnTarget, kcalFromMacros, scaleAmount, scaleMacros, sumMacros, totalsByDay, weeklySummary } from '../totals';
import { dailyWeights, movingAverage, weightChange } from '../weight';

describe('sumMacros', () => {
  it('sums and rounds', () => {
    const t = sumMacros([
      { calories: 100.04, protein_g: 10.01, carbs_g: 5, fat_g: 1 },
      { calories: 50, protein_g: 0.05, carbs_g: 5, fat_g: 2 },
    ]);
    expect(t).toEqual({ calories: 150, protein_g: 10.1, carbs_g: 10, fat_g: 3, fiber_g: null, sugar_g: null });
  });
  it('handles empty', () => {
    expect(sumMacros([]).calories).toBe(0);
  });
  it('sums fiber only when present', () => {
    expect(sumMacros([{ calories: 1, fiber_g: 2 }, { calories: 1 }]).fiber_g).toBe(2);
  });
});

describe('scaleMacros / scaleAmount', () => {
  it('scales by multiplier', () => {
    expect(scaleMacros({ calories: 200, protein_g: 10, carbs_g: 20, fat_g: 5, fiber_g: null }, 1.5)).toMatchObject({
      calories: 300,
      protein_g: 15,
      carbs_g: 30,
      fat_g: 7.5,
      fiber_g: null,
    });
  });
  it('ignores invalid multipliers', () => {
    expect(scaleMacros({ calories: 200, protein_g: 0, carbs_g: 0, fat_g: 0 }, 0).calories).toBe(200);
  });
  it('prefixes amount', () => {
    expect(scaleAmount('150 g', 0.5, 'en')).toBe('75 g');
    expect(scaleAmount('2 slices (40 g)', 2, 'en')).toBe('4 slices (80 g)');
    expect(scaleAmount('a bowl', 1.5, 'en')).toBe('1.5 × a bowl');
    expect(scaleAmount('150 g', 1)).toBe('150 g');
  });
});

describe('targets & weekly summary', () => {
  it('kcalFromMacros', () => expect(kcalFromMacros({ protein_g: 10, carbs_g: 10, fat_g: 10 })).toBe(170));
  it('isOnTarget within 10%', () => {
    expect(isOnTarget(2100, 2000)).toBe(true);
    expect(isOnTarget(2300, 2000)).toBe(false);
    expect(isOnTarget(0, 2000)).toBe(false);
  });
  it('averages over logged days only', () => {
    const byDay = totalsByDay([
      { date: '2026-11-16', calories: 2000, protein_g: 100, carbs_g: 200, fat_g: 70 },
      { date: '2026-11-17', calories: 1000, protein_g: 50, carbs_g: 100, fat_g: 30 },
      { date: '2026-11-17', calories: 1000, protein_g: 50, carbs_g: 100, fat_g: 30 },
      { date: '2026-11-18', calories: 3000, protein_g: 150, carbs_g: 300, fat_g: 100 },
    ]);
    const s = weeklySummary(byDay, ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19'], 2000);
    expect(s.loggedDays).toBe(3);
    expect(s.avg.calories).toBe(2333);
    expect(s.daysOnTarget).toBe(2);
  });
  it('leaves out days answered "not a full day of eating"', () => {
    const byDay = totalsByDay([
      { date: '2026-11-16', calories: 2000, protein_g: 100, carbs_g: 200, fat_g: 70 },
      { date: '2026-11-17', calories: 400, protein_g: 20, carbs_g: 40, fat_g: 10 },
    ]);
    const s = weeklySummary(byDay, ['2026-11-16', '2026-11-17'], 2000, 0.1, new Set(['2026-11-17']));
    expect(s.loggedDays).toBe(1);
    expect(s.avg.calories).toBe(2000);
    expect(s.daysOnTarget).toBe(1);
  });
});

describe('weight', () => {
  const w = [
    { date: '2026-11-01', weight_kg: 80 },
    { date: '2026-11-02', weight_kg: 81 },
    { date: '2026-11-03', weight_kg: 79 },
    { date: '2026-11-10', weight_kg: 78 },
  ];
  it('moving average uses a 7-day calendar window', () => {
    const ma = movingAverage(w);
    expect(ma.map((p) => p.weight_kg)).toEqual([80, 80.5, 80, 78]);
  });
  it('weightChange over a week', () => {
    expect(weightChange(w, 7)).toBe(-2);
  });
  it('weightChange returns null without data', () => {
    expect(weightChange([{ date: '2026-11-01', weight_kg: 80 }], 7)).toBeNull();
  });
  it('dailyWeights keeps the latest per day', () => {
    expect(
      dailyWeights([
        { date: '2026-11-01', weight_kg: 80, created_at: '2026-11-01T07:00:00Z' },
        { date: '2026-11-01', weight_kg: 79.5, created_at: '2026-11-01T08:00:00Z' },
      ]),
    ).toEqual([{ date: '2026-11-01', weight_kg: 79.5 }]);
  });
});
