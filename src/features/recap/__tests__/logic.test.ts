import { buildRecap, periodRange, shiftPeriod } from '../logic';

const at = (day: string, h = 18) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).toISOString();

describe('periods', () => {
  it('month and year ranges', () => {
    expect(periodRange({ kind: 'month', year: 2026, month: 1 })).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(periodRange({ kind: 'month', year: 2026, month: 11 })).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(periodRange({ kind: 'year', year: 2026, month: 0 })).toEqual({ start: '2026-01-01', end: '2026-12-31' });
  });
  it('shifts across years', () => {
    expect(shiftPeriod({ kind: 'month', year: 2026, month: 0 }, -1)).toEqual({ kind: 'month', year: 2025, month: 11 });
    expect(shiftPeriod({ kind: 'month', year: 2026, month: 11 }, 1)).toEqual({ kind: 'month', year: 2027, month: 0 });
    expect(shiftPeriod({ kind: 'year', year: 2026, month: 3 }, -1).year).toBe(2025);
  });
});

describe('buildRecap', () => {
  const r = buildRecap({
    start: '2026-11-01',
    end: '2026-11-30',
    workouts: [
      { started_at: at('2026-11-02'), duration_seconds: 3600, total_volume_kg: 5000 },
      { started_at: at('2026-11-02', 20), duration_seconds: 600, total_volume_kg: '500' },
      { started_at: at('2026-10-30'), duration_seconds: 3600, total_volume_kg: 9999 },
    ],
    sets: [
      { exercise_id: 'bench', set_type: 'normal', is_pr: true, performed_at: at('2026-11-02') },
      { exercise_id: 'bench', set_type: 'normal', is_pr: false, performed_at: at('2026-11-02') },
      { exercise_id: 'bench', set_type: 'warmup', is_pr: false, performed_at: at('2026-11-02') },
      { exercise_id: 'squat', set_type: 'normal', is_pr: false, performed_at: at('2026-11-02') },
      { exercise_id: 'squat', set_type: 'normal', is_pr: true, performed_at: at('2026-10-30') },
    ],
    items: [
      { date: '2026-11-02', calories: 2000, protein_g: 150 },
      { date: '2026-11-03', calories: 3000, protein_g: 100 },
      { date: '2026-11-04', calories: 500, protein_g: 10 },
    ],
    water: [
      { date: '2026-11-02', amount_ml: 1000 },
      { date: '2026-11-02', amount_ml: '1000' },
      { date: '2026-11-03', amount_ml: 1000 },
    ],
    weights: [
      { date: '2026-10-31', weight_kg: 80 },
      { date: '2026-11-15', weight_kg: 80 },
      { date: '2026-11-29', weight_kg: 80 },
    ],
    calorieGoal: 2000,
    tolerance: 0.1,
    partial: new Set(['2026-11-04']),
  });
  it('training', () => {
    expect(r).toMatchObject({ workouts: 2, trainingSec: 4200, volumeKg: 5500, workingSets: 3, prs: 1, trainingDays: 1, topExercise: { id: 'bench', sets: 2 } });
  });
  it('nutrition skips partial days', () => {
    expect(r).toMatchObject({ loggedDays: 2, avgKcal: 2500, avgProtein: 125, daysOnTarget: 1, avgWaterMl: 1500 });
  });
  it('weight change from the trend', () => {
    expect(r.weightChange).toBe(0);
    expect(r.weightEnd).toBe(80);
  });
  it('empty period', () => {
    const e = buildRecap({ start: '2026-01-01', end: '2026-01-31', workouts: [], sets: [], items: [], water: [], weights: [], calorieGoal: 2000, tolerance: 0.1 });
    expect(e).toMatchObject({ workouts: 0, topExercise: null, loggedDays: 0, avgKcal: 0, weightChange: null, weightEnd: null });
  });
});
