import { buildProgressReport, startLevel, type ReportInput } from '../report';
import { ALL_PARTS, allParts, anyPart, MAX_RANGE_DAYS, PARTS, rangeDays, rangeFor, togglePart, type Part } from '../range';

const base = (over: Partial<ReportInput> = {}): ReportInput => ({
  lang: 'en',
  range: { start: '2026-12-01', end: '2026-12-01' },
  parts: ALL_PARTS,
  units: { weight: 'kg', distance: 'km', water: 'ml' },
  year: 2026,
  profile: { sex: 'male', birthYear: 1996, heightCm: 180, goal: 'lose', goalWeightKg: 75, activity: 'moderate' },
  goals: { calories: 2200, protein_g: 160, carbs_g: 230, fat_g: 70, waterMl: 2500, workoutsPerWeek: 3, onTargetPct: 10 },
  workouts: [{ id: 'w1', name: 'Push', started_at: new Date(2026, 11, 1, 18, 5).toISOString(), duration_seconds: 3300, total_volume_kg: 5400, notes: 'felt strong' }],
  sets: [
    { workout_id: 'w1', exercise_id: 'bench', set_type: 'warmup', reps: 10, weight_kg: 40, is_pr: false, position: 0, performed_at: new Date(2026, 11, 1, 18, 10).toISOString() },
    { workout_id: 'w1', exercise_id: 'bench', set_type: 'normal', reps: 5, weight_kg: 100, is_pr: true, position: 1, performed_at: new Date(2026, 11, 1, 18, 15).toISOString() },
    { workout_id: 'w1', exercise_id: 'plank', set_type: 'normal', reps: 0, weight_kg: 0, duration_seconds: 90, is_pr: false, position: 0, performed_at: new Date(2026, 11, 1, 18, 40).toISOString() },
  ],
  exerciseName: (id) => ({ bench: 'Bench Press', plank: 'Plank' })[id] ?? id,
  trackingOf: (id) => (id === 'plank' ? 'duration' : 'weight_reps'),
  entries: [{ id: 'e1', date: '2026-12-01', title: 'Breakfast bowl', logged_at: new Date(2026, 11, 1, 8, 0).toISOString() }],
  items: [{ meal_entry_id: 'e1', date: '2026-12-01', name: 'Oats', amount: '80 g', calories: 300, protein_g: 10, carbs_g: 54, fat_g: 6 }],
  water: [{ date: '2026-12-01', amount_ml: 1500 }],
  weights: [
    { date: '2026-11-28', weight_kg: 82.4 },
    { date: '2026-12-01', weight_kg: 82 },
  ],
  measurements: [{ date: '2026-12-01', waist_cm: 88, body_fat_pct: 18.5 }],
  maintenance: { kcal: 2450, plusMinus: 120, days: 18 },
  creatine: { setup: { usedBefore: false, frequency: 'daily', doseG: 5, since: '2026-11-20' }, logs: [{ date: '2026-11-30' }, { date: '2026-12-01' }] },
  fasts: [
    { started_at: new Date(2026, 10, 30, 20, 0).toISOString(), ended_at: new Date(2026, 11, 1, 12, 30).toISOString(), target_hours: 16 },
    { started_at: new Date(2026, 11, 1, 20, 0).toISOString(), ended_at: null, target_hours: 16 },
  ],
  nowMs: new Date(2026, 11, 2, 1, 0).getTime(),
  ...over,
});

const only = (...ks: Part[]) => Object.fromEntries(PARTS.map((k) => [k, ks.includes(k)])) as Record<Part, boolean>;

describe('parts', () => {
  it('toggles and checks', () => {
    const p = togglePart(ALL_PARTS, 'water');
    expect(p.water).toBe(false);
    expect(allParts(p)).toBe(false);
    expect(anyPart(p)).toBe(true);
    expect(anyPart(only())).toBe(false);
  });
});

describe('rangeFor', () => {
  it('day / week / month end on the given day', () => {
    expect(rangeFor('day', '2026-12-06')).toEqual({ start: '2026-12-06', end: '2026-12-06' });
    expect(rangeFor('week', '2026-12-06')).toEqual({ start: '2026-11-30', end: '2026-12-06' });
    expect(rangeDays(rangeFor('month', '2026-12-06'))).toBe(30);
  });
  it('custom swaps reversed days and caps at a year', () => {
    expect(rangeFor('custom', '2026-12-01', '2026-12-05')).toEqual({ start: '2026-12-01', end: '2026-12-05' });
    expect(rangeDays(rangeFor('custom', '2026-12-06', '2020-01-01'))).toBe(MAX_RANGE_DAYS);
  });
});

describe('buildProgressReport', () => {
  it('starts detailed for short periods', () => {
    expect(startLevel(1)).toBe(2);
    expect(startLevel(30)).toBe(1);
    expect(startLevel(90)).toBe(0);
  });

  it('includes everything for "all" and asks the AI to ask first', () => {
    const { text, level } = buildProgressReport(base());
    expect(level).toBe(2);
    expect(text).toMatch(/^Kubat progress data/);
    expect(text).toContain('ask me what I would like to know');
    expect(text).toContain('male, 30 years old, 180 cm tall, goal: lose weight, goal weight 75 kg');
    expect(text).toContain('Push · 55 min · volume 5,400 kg · 1 PR');
    expect(text).toContain('Bench Press: 40×10 (W), 100×5 PR');
    expect(text).toContain('Plank: 1:30');
    expect(text).toContain('Notes: felt strong');
    expect(text).toContain('08:00 Breakfast bowl (300 kcal, P 10 g)');
    expect(text).toContain('300 kcal, P 10 g, C 54 g, F 6 g · water 1.5 l');
    expect(text).toContain('· Oats 80 g: 300 kcal');
    expect(text).toContain('Last weigh-in before the period: 82.4 kg on 2026-11-28.');
    expect(text).toContain('2026-12-01: 82');
    expect(text).toContain('waist 88 cm, body fat 18.5%');
  });

  it('gym only leaves out food and body; diet only leaves out training', () => {
    const gym = buildProgressReport(base({ parts: only('gym') })).text;
    expect(gym).toContain('## Training');
    expect(gym).not.toContain('## Nutrition');
    expect(gym).not.toContain('## Body');
    const diet = buildProgressReport(base({ parts: only('food', 'water') })).text;
    expect(diet).not.toContain('## Training');
    expect(diet).toContain('## Nutrition');
    const both = buildProgressReport(base({ parts: only('gym', 'food', 'water') })).text;
    expect(both).toContain('## Training');
    expect(both).toContain('## Nutrition');
    expect(both).not.toContain('## Body');
  });

  it('each part can be sent on its own', () => {
    const water = buildProgressReport(base({ parts: only('water') })).text;
    expect(water).toContain('## Water');
    expect(water).toContain('Daily water goal: 2.5 l.');
    expect(water).toContain('- 2026-12-01 Tue: water 1.5 l');
    expect(water).not.toContain('kcal');
    expect(water).not.toContain('## About me');
    const food = buildProgressReport(base({ parts: only('food') })).text;
    expect(food).toContain('## Nutrition');
    expect(food).not.toContain('water 1.5 l');
    const weight = buildProgressReport(base({ parts: only('weight') })).text;
    expect(weight).toContain('2026-12-01: 82');
    expect(weight).not.toContain('waist');
    const body = buildProgressReport(base({ parts: only('body') })).text;
    expect(body).toContain('waist 88 cm');
    expect(body).not.toContain('Weigh-ins');
    const me = buildProgressReport(base({ parts: only('me') })).text;
    expect(me).toContain('## About me');
    expect(me).not.toContain('## Training');
  });

  it('includes maintenance, creatine and fasting', () => {
    const text = buildProgressReport(base()).text;
    expect(text).toContain('Maintenance estimate from my intake and weight trend: 2,450 kcal ± 120 (based on 18 days).');
    expect(text).toContain('Setup: 5 g a dose, every day, since 2026-11-20, new to creatine.');
    expect(text).toContain('Taken on 1 of 1 days.');
    expect(text).toContain('Days taken: 2026-12-01');
    expect(text).toContain('Creatine can add about 1–2 kg');
    expect(text).toContain('Finished fasts: 0, average 0 h');
    expect(text).toContain('2026-12-01 20:00 → still going: 5 h so far (goal 16 h)');
    const week = buildProgressReport(base({ range: { start: '2026-11-25', end: '2026-12-01' } })).text;
    expect(week).toContain('Finished fasts: 1, average 16.5 h, goal reached in 1.');
    expect(week).toContain('2026-11-30 20:00 → 2026-12-01 12:30: 16.5 h (goal 16 h, reached)');
    const initial = buildProgressReport(base({ maintenance: { kcal: 2300 } })).text;
    expect(initial).toContain('from my profile (not enough logged days yet): 2,300 kcal');
    const off = buildProgressReport(base({ parts: only('gym') })).text;
    expect(off).not.toContain('## Creatine');
    expect(off).not.toContain('## Fasting');
  });

  it('converts to the user units', () => {
    const text = buildProgressReport(base({ units: { weight: 'lb', distance: 'mi', water: 'floz' } })).text;
    expect(text).toContain('Bench Press: 88.2×10 (W), 220.5×5 PR');
    expect(text).toContain('water 51 fl oz');
    expect(text).toContain('waist 34.6 in');
  });

  it('compact level shows the best set per exercise and skips empty days', () => {
    const r = buildProgressReport(base({ range: { start: '2026-09-01', end: '2026-12-01' } }));
    expect(r.level).toBe(0);
    expect(r.text).toContain('Bench Press: 1 sets, best 100×5 PR');
    expect(r.text).not.toContain('2026-09-02');
    expect(r.text).not.toContain('Oats');
  });

  it('gets shorter when the text is too long', () => {
    const r = buildProgressReport(base(), 1200);
    expect(r.shortened).toBe(true);
    expect(r.level).toBeLessThan(2);
    expect(r.text).toContain('Some details were left out');
  });

  it('says when nothing was logged', () => {
    const text = buildProgressReport(base({ workouts: [], items: [], water: [], entries: [], weights: [], measurements: [] })).text;
    expect(text).toContain('No workouts logged in this period.');
    expect(text).toContain('No food logged in this period.');
    expect(text).toContain('No weigh-ins in this period.');
    expect(text).toContain('No water logged in this period.');
    expect(text).toContain('No body measurements in this period.');
  });

  it('Turkish report uses Turkish text and decimal comma', () => {
    const text = buildProgressReport(base({ lang: 'tr' })).text;
    expect(text).toMatch(/^Kubat ilerleme verisi/);
    expect(text).toContain('Bench Press: 40×10 (W), 100×5 PR');
    expect(text).toContain('yağ oranı 18,5%');
    expect(text).toContain('K 54 g, Y 6 g · su 1,5 l');
  });

  it('a meal with one food of the same name is one line', () => {
    const text = buildProgressReport(base({ entries: [{ id: 'e1', date: '2026-12-01', title: 'Oats', logged_at: new Date(2026, 11, 1, 8, 0).toISOString() }] })).text;
    expect(text).toContain('  08:00 Oats 80 g: 300 kcal, P 10, C 54, F 6');
    expect(text).not.toContain('· Oats');
  });

  it('marks partial days and leaves them out of averages', () => {
    const text = buildProgressReport(base({ partial: new Set(['2026-12-01']) })).text;
    expect(text).toContain('Food logged on 0 of 1 days');
    expect(text).toContain('not a full day of eating');
  });
});
