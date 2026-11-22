import { ALL_START, bodyStats, dailyCalories, heatLevel, latestPRs, nutritionSummary, rangeStart, volumeByDay, weeklyWorkouts } from '../aggregate';

const iso = (day: string, h = 10) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, h).toISOString();
};
const macros = (calories: number, protein_g = 0, carbs_g = 0, fat_g = 0) => ({ calories, protein_g, carbs_g, fat_g });

describe('rangeStart', () => {
  it('is inclusive of the ref day', () => {
    expect(rangeStart('1W', '2026-11-20')).toBe('2026-11-14');
    expect(rangeStart('1M', '2026-11-20')).toBe('2026-10-22');
    expect(rangeStart('ALL', '2026-11-20')).toBe(ALL_START);
  });
});

describe('weeklyWorkouts', () => {
  const ws = [
    { started_at: iso('2026-11-02'), total_volume_kg: 1000 },
    { started_at: iso('2026-11-04'), total_volume_kg: '500' },
    { started_at: iso('2026-11-18'), total_volume_kg: 2000 },
  ];
  it('buckets by Monday week incl. empty weeks', () => {
    const r = weeklyWorkouts(ws, '2026-11-01', '2026-11-20');
    expect(r.map((w) => w.week)).toEqual(['2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16']);
    expect(r.map((w) => w.count)).toEqual([0, 2, 0, 1]);
    expect(r[1].volume).toBe(1500);
  });
  it('ALL starts at the first workout week', () => {
    const r = weeklyWorkouts(ws, ALL_START, '2026-11-20');
    expect(r[0].week).toBe('2026-11-02');
    expect(r).toHaveLength(3);
  });
  it('uses the local day of late-evening workouts', () => {
    const r = weeklyWorkouts([{ started_at: iso('2026-11-15', 23), total_volume_kg: 1 }], '2026-11-09', '2026-11-20');
    expect(r.find((w) => w.week === '2026-11-09')?.count).toBe(1);
  });
});

describe('volumeByDay / heatLevel', () => {
  it('sums per day', () => {
    const m = volumeByDay([
      { started_at: iso('2026-11-02', 8), total_volume_kg: 100 },
      { started_at: iso('2026-11-02', 18), total_volume_kg: 50 },
    ]);
    expect(m.get('2026-11-02')).toBe(150);
  });
  it('maps to 0..4', () => {
    expect(heatLevel(0, 100)).toBe(0);
    expect(heatLevel(10, 100)).toBe(1);
    expect(heatLevel(30, 100)).toBe(2);
    expect(heatLevel(60, 100)).toBe(3);
    expect(heatLevel(100, 100)).toBe(4);
    expect(heatLevel(5, 0)).toBe(1);
  });
  it('scales between min and max when given', () => {
    expect(heatLevel(6000, 9000, 6000)).toBe(1);
    expect(heatLevel(7600, 9000, 6000)).toBe(3);
    expect(heatLevel(9000, 9000, 6000)).toBe(4);
    expect(heatLevel(5000, 5000, 5000)).toBe(3);
  });
});

describe('bodyStats', () => {
  it('computes start/current/change in range', () => {
    const w = [
      { date: '2026-10-01', weight_kg: 82 },
      { date: '2026-11-01', weight_kg: 80 },
      { date: '2026-11-15', weight_kg: 79.4 },
    ];
    expect(bodyStats(w, '2026-10-15', '2026-11-20')).toEqual({ start: 80, current: 79.4, change: -0.6, min: 79.4, max: 80 });
    expect(bodyStats(w, '2026-12-01', '2026-12-31')).toBeNull();
  });
});

describe('nutritionSummary', () => {
  it('averages logged days only and counts days on target', () => {
    const byDay = new Map([
      ['2026-11-18', macros(2000, 150, 200, 60)],
      ['2026-11-19', macros(2600, 150, 300, 80)],
      ['2026-11-20', macros(0)],
      ['2026-10-01', macros(5000)],
    ]);
    const s = nutritionSummary(byDay, '2026-11-14', '2026-11-20', 2100);
    expect(s.loggedDays).toBe(2);
    expect(s.avgCalories).toBe(2300);
    expect(s.avgProtein).toBe(150);
    expect(s.daysOnTarget).toBe(1);
    expect(s.split.protein + s.split.carbs + s.split.fat).toBeCloseTo(1);
  });
  it('handles no data', () => {
    const s = nutritionSummary(new Map(), '2026-11-14', '2026-11-20', 2000);
    expect(s.loggedDays).toBe(0);
    expect(s.avgCalories).toBe(0);
  });
});

describe('nutritionSummary exclusions', () => {
  it('leaves out partial days', () => {
    const byDay = new Map([
      ['2026-11-18', macros(2000)],
      ['2026-11-19', macros(500)],
    ]);
    const all = nutritionSummary(byDay, '2026-11-18', '2026-11-19', 2000);
    const ex = nutritionSummary(byDay, '2026-11-18', '2026-11-19', 2000, 0.1, new Set(['2026-11-19']));
    expect(all.loggedDays).toBe(2);
    expect(ex).toMatchObject({ loggedDays: 1, avgCalories: 2000, daysOnTarget: 1 });
  });
});

describe('dailyCalories', () => {
  it('marks empty days as not logged (null), not 0', () => {
    const r = dailyCalories(new Map([['2026-11-19', macros(1800)]]), '2026-11-18', '2026-11-20');
    expect(r).toEqual([
      { day: '2026-11-18', kcal: null, partial: false },
      { day: '2026-11-19', kcal: 1800, partial: false },
      { day: '2026-11-20', kcal: null, partial: false },
    ]);
  });
  it('flags days answered "not a full day"', () => {
    const r = dailyCalories(new Map([['2026-11-19', macros(600)]]), '2026-11-19', '2026-11-19', 366, new Set(['2026-11-19']));
    expect(r).toEqual([{ day: '2026-11-19', kcal: 600, partial: true }]);
  });
});

describe('latestPRs', () => {
  it('keeps the newest PR per exercise', () => {
    const r = latestPRs([
      { exercise_id: 'a', weight_kg: 100, reps: 5, performed_at: '2026-11-01T10:00:00Z' },
      { exercise_id: 'a', weight_kg: 105, reps: 5, performed_at: '2026-11-10T10:00:00Z' },
      { exercise_id: 'b', weight_kg: 60, reps: 8, performed_at: '2026-11-05T10:00:00Z' },
    ]);
    expect(r.map((s) => [s.exercise_id, s.weight_kg])).toEqual([
      ['a', 105],
      ['b', 60],
    ]);
  });
});
