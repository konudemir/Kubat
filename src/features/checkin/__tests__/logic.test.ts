import { buildCheckin, defaultCheckinWeek, type CheckinInput } from '../logic';

const week = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'];
const base = (p: Partial<CheckinInput> = {}): CheckinInput => ({
  weekStart: '2026-11-16',
  today: '2026-11-23',
  intake: new Map(week.map((d) => [d, { calories: 2000, protein_g: 150 }])),
  partialDays: new Set(),
  weights: [{ date: '2026-11-15', weight_kg: 80 }, ...week.map((d, i) => ({ date: d, weight_kg: 80 - (i + 1) * 0.08 }))],
  workouts: [
    { started_at: new Date(2026, 10, 17, 18).toISOString(), total_volume_kg: 5000, pr_count: 1, duration_seconds: 3600 },
    { started_at: new Date(2026, 10, 20, 18).toISOString(), total_volume_kg: 6000, pr_count: 0, duration_seconds: 3000 },
    { started_at: new Date(2026, 10, 24, 18).toISOString(), total_volume_kg: 9999, pr_count: 3, duration_seconds: 3000 },
  ],
  waterByDay: new Map([
    ['2026-11-16', 2600],
    ['2026-11-17', 1500],
  ]),
  creatineDays: new Set(['2026-11-16', '2026-11-18']),
  goals: { calories: 2000, protein_g: 160, waterMl: 2500, workoutsPerWeek: 3, onTarget: 0.1 },
  goal: { kind: 'lose', kgPerWeek: -0.5 },
  ...p,
});

describe('weekly check-in', () => {
  it('summarises a full week', () => {
    const c = buildCheckin(base());
    expect(c.daysElapsed).toBe(7);
    expect(c.nutrition).toMatchObject({ loggedDays: 7, avgCalories: 2000, avgProtein: 150, daysOnTarget: 7, calorieDiff: 0 });
    expect(c.training).toEqual({ workouts: 2, goal: 3, volumeKg: 11000, prs: 1, minutes: 110 });
    expect(c.habits).toEqual({ waterAvgMl: 2050, waterGoalDays: 1, creatineDays: 2 });
    expect(c.weight.weighIns).toBe(7);
    expect(c.weight.change).toBeLessThan(0);
  });
  it('leaves partial days out of nutrition', () => {
    const intake = new Map(base().intake);
    intake.set('2026-11-18', { calories: 500, protein_g: 20 });
    const c = buildCheckin(base({ intake, partialDays: new Set(['2026-11-18']) }));
    expect(c.nutrition.loggedDays).toBe(6);
    expect(c.nutrition.avgCalories).toBe(2000);
  });
  it('a week in progress only counts days so far', () => {
    const c = buildCheckin(base({ today: '2026-11-18' }));
    expect(c.daysElapsed).toBe(3);
    expect(c.nutrition.loggedDays).toBe(3);
    expect(c.training.workouts).toBe(1);
  });
  it('gives plain takeaways', () => {
    const c = buildCheckin(base({ goals: { calories: 2000, protein_g: 190, waterMl: 2500, workoutsPerWeek: 3, onTarget: 0.1 } }));
    expect(c.insights[0]).toMatch(/Every day logged/);
    expect(c.insights.some((s) => /Protein averaged 150 g/.test(s))).toBe(true);
    expect(buildCheckin(base()).insights.some((s) => /Protein/.test(s))).toBe(false);
    expect(c.insights.length).toBeLessThanOrEqual(4);
    const empty = buildCheckin(base({ intake: new Map(), weights: [], workouts: [] }));
    expect(empty.insights[0]).toMatch(/No full days/);
    expect(empty.weight.change).toBeNull();
  });
  it('defaults to last week early in the week', () => {
    expect(defaultCheckinWeek('2026-11-23')).toBe('2026-11-16'); // Monday
    expect(defaultCheckinWeek('2026-11-26')).toBe('2026-11-23'); // Thursday
  });
});
