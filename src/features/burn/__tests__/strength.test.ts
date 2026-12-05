import { entryBurn, type BurnProfile, type Entry } from '../logic/calc';
import { coreWorkoutIds, isCoreWorkout, splitWorkoutCounts, massClass, setSeconds, strengthBurn, type BurnSet } from '../logic/strength';

const P: BurnProfile = { sex: 'male', age: 30, heightCm: 180, weightKg: 75 };
const sets = (n: number, cls: BurnSet['cls'], reps = 10, setType = 'normal'): BurnSet[] =>
  Array.from({ length: n }, () => ({ exerciseId: 'x', cls, setType, reps }));
/** average MET over the session, from net kcal */
const metOf = (net: number, minutes: number) => 1 + net / (1.05 * 75 * (minutes / 60));

describe('massClass', () => {
  it('groups exercises by the muscle mass they use', () => {
    expect(massClass({ id: 'sq', primaryMuscles: ['quadriceps'] })).toBe('large');
    expect(massClass({ id: 'bp', primaryMuscles: ['chest'] })).toBe('medium');
    expect(massClass({ id: 'curl', primaryMuscles: ['biceps'] })).toBe('small');
    expect(massClass({ id: 'crunch', primaryMuscles: ['abdominals'] })).toBe('core');
    expect(massClass({ id: 'run', primaryMuscles: ['quadriceps'], tracking: 'cardio' })).toBe('cardio');
    expect(massClass(undefined)).toBe('medium');
  });
});

describe('setSeconds', () => {
  it('uses 3 s per rep within 10–90 s, or the logged time', () => {
    expect(setSeconds({ exerciseId: 'x', cls: 'medium', setType: 'normal', reps: 10 })).toBe(30);
    expect(setSeconds({ exerciseId: 'x', cls: 'medium', setType: 'normal', reps: 2 })).toBe(10);
    expect(setSeconds({ exerciseId: 'x', cls: 'medium', setType: 'normal', reps: 50 })).toBe(90);
    expect(setSeconds({ exerciseId: 'x', cls: 'core', setType: 'normal', reps: 0, durationSeconds: 60 })).toBe(60);
    expect(setSeconds({ exerciseId: 'x', cls: 'medium', setType: 'normal', reps: 0 })).toBe(0);
  });
});

describe('strengthBurn', () => {
  it('puts a typical upper-body hour near the Compendium "multiple exercises" value (3.5 MET)', () => {
    const b = strengthBurn(75, sets(18, 'medium'), 3600);
    expect(metOf(b.net, 60)).toBeGreaterThan(3.2);
    expect(metOf(b.net, 60)).toBeLessThan(3.9);
  });
  it('makes a hard leg day cost more (Compendium squats / vigorous 5–6 MET range)', () => {
    const legs = strengthBurn(75, sets(18, 'large', 10), 3600);
    const upper = strengthBurn(75, sets(18, 'medium', 10), 3600);
    expect(legs.net).toBeGreaterThan(upper.net * 1.15);
    expect(metOf(legs.net, 60)).toBeLessThan(6);
  });
  it('counts what was done: more sets in the same time burn more, long idle time burns little', () => {
    const dense = strengthBurn(75, sets(25, 'medium'), 45 * 60);
    const sparse = strengthBurn(75, sets(8, 'medium'), 90 * 60);
    expect(dense.net).toBeGreaterThan(sparse.net);
  });
  it('counts warm-ups half and core / arm sets less than big lifts', () => {
    expect(strengthBurn(75, sets(10, 'medium', 10, 'warmup'), 0).net).toBeCloseTo(strengthBurn(75, sets(10, 'medium'), 0).net / 2, 5);
    expect(strengthBurn(75, sets(10, 'core'), 0).net).toBeLessThan(strengthBurn(75, sets(10, 'large'), 0).net);
  });
  it('uses the speed for cardio sets', () => {
    const run = strengthBurn(75, [{ exerciseId: 'Running', cls: 'cardio', setType: 'normal', reps: 0, durationSeconds: 1800, distanceM: 5000 }], 1800);
    // 10 km/h running ≈ 9.6 MET → ≈ 340 kcal net in 30 min for 75 kg
    expect(run.net).toBeGreaterThan(300);
    expect(run.net).toBeLessThan(380);
  });
  it('scales with body weight', () => {
    expect(strengthBurn(100, sets(10, 'medium'), 3600).net).toBeCloseTo((strengthBurn(50, sets(10, 'medium'), 3600).net * 2), 5);
  });
});

describe('entryBurn with logged sets', () => {
  const base: Entry = { key: 'w', activityId: 'weights', minutes: 60, intensity: 'vigorous', workoutId: 'w1', sets: sets(18, 'medium') };
  it('uses the sets instead of the effort choice', () => {
    const b = entryBurn(P, base);
    expect(b.method).toBe('sets');
    expect(entryBurn(P, { ...base, intensity: 'light' }).net).toBeCloseTo(b.net, 5);
  });
  it('still lets heart rate and watch calories win', () => {
    expect(entryBurn(P, { ...base, heartRate: 130 }).method).toBe('hr');
    expect(entryBurn(P, { ...base, deviceKcal: 300 }).method).toBe('device');
  });
  it('falls back to the MET when there are no sets', () => {
    expect(entryBurn(P, { ...base, sets: [] }).method).toBe('met');
  });
});

describe('isCoreWorkout', () => {
  const lib = new Map([
    ['crunch', { id: 'crunch', primaryMuscles: ['abdominals'] }],
    ['plank', { id: 'plank', primaryMuscles: ['abdominals'] }],
    ['bench', { id: 'bench', primaryMuscles: ['chest'] }],
  ]);
  const look = (id: string) => lib.get(id);
  const s = (exercise_id: string, set_type = 'normal') => ({ exercise_id, set_type, done: true });
  it('is a core workout above 80 % core working sets', () => {
    expect(isCoreWorkout([s('crunch'), s('crunch'), s('plank'), s('plank'), s('crunch'), s('bench')], look)).toBe(true); // 5/6
    expect(isCoreWorkout([s('crunch'), s('crunch'), s('plank'), s('plank'), s('bench')], look)).toBe(false); // 4/5 = 80 %
  });
  it('ignores warm-ups and unfinished sets', () => {
    expect(isCoreWorkout([s('crunch'), s('bench', 'warmup'), { exercise_id: 'bench', set_type: 'normal', done: false }], look)).toBe(true);
    expect(isCoreWorkout([], look)).toBe(false);
  });
});

describe('coreWorkoutIds / splitWorkoutCounts', () => {
  const lib = new Map([
    ['crunch', { id: 'crunch', primaryMuscles: ['abdominals'] }],
    ['bench', { id: 'bench', primaryMuscles: ['chest'] }],
  ]);
  const s = (workout_id: string, exercise_id: string) => ({ workout_id, exercise_id, set_type: 'normal', done: true });
  it('groups sets per workout and keeps the core ones', () => {
    const ids = coreWorkoutIds([s('a', 'crunch'), s('a', 'crunch'), s('b', 'bench'), s('b', 'crunch')], (id) => lib.get(id));
    expect([...ids]).toEqual(['a']);
    expect(splitWorkoutCounts([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ids)).toEqual({ gym: 2, core: 1 });
  });
});
