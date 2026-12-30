import { coreWorkoutIds, isCoreExercise, isCoreWorkout, isCoreWorkoutName, splitWorkoutCounts } from '../core';

const lib = new Map([
  ['crunch', { primaryMuscles: ['abdominals'] }],
  ['bench', { primaryMuscles: ['chest'] }],
  ['run', { primaryMuscles: ['quadriceps'], tracking: 'cardio' }],
  ['imported', { primaryMuscles: [], custom: true, name: 'Decline Crunch' }],
]);
const look = (id: string) => lib.get(id);
const s = (exercise_id: string, set_type = 'normal', workout_id = 'a') => ({ workout_id, exercise_id, set_type, done: true });

describe('isCoreExercise', () => {
  const custom = (name: string) => isCoreExercise({ primaryMuscles: [], custom: true, name });
  it('knows custom exercises without muscles by name', () => {
    for (const n of ['Decline Crunch', 'Sit-Up', 'Knee Raise (Captain’s Chair)', 'V Up', 'Ab Wheel', 'Toes to Bar', 'MEKİK', 'Karın sıkıştırma', 'Bacak kaldırma']) expect([n, custom(n)]).toEqual([n, true]);
    for (const n of ['Calf Raise', 'Side Leg Raise', 'Lateral Raise', 'Cable Row', 'Absolute Press', 'Hip Abductor', 'Score Press']) expect([n, custom(n)]).toEqual([n, false]);
  });
  it('uses the muscles for bundled exercises', () => {
    expect(isCoreExercise({ primaryMuscles: ['quadriceps'], name: 'Core Squat' })).toBe(false);
    expect(isCoreExercise(undefined)).toBe(false);
  });
});

describe('isCoreWorkout', () => {
  it('needs more than half core working sets', () => {
    expect(isCoreWorkout([s('crunch'), s('imported'), s('bench')], look)).toBe(true);
    expect(isCoreWorkout([s('crunch'), s('bench')], look)).toBe(false);
  });
  it('ignores warm-ups, unfinished sets and cardio', () => {
    expect(isCoreWorkout([s('crunch'), s('bench', 'warmup'), { ...s('bench'), done: false }, s('run'), s('run')], look)).toBe(true);
    expect(isCoreWorkout([s('run')], look)).toBe(false);
    expect(isCoreWorkout([], look)).toBe(false);
  });
});

it('isCoreWorkoutName accepts only names that are just about the core', () => {
  for (const n of ['Core', 'Abs day 2', 'KARIN', 'Karın antrenmanı', 'Six pack workout']) expect([n, isCoreWorkoutName(n)]).toEqual([n, true]);
  for (const n of ['Legs & abs', 'Push', 'Evening workout', '']) expect([n, isCoreWorkoutName(n)]).toEqual([n, false]);
});

describe('coreWorkoutIds / splitWorkoutCounts', () => {
  it('groups sets per workout; name helps and the own answer wins', () => {
    const sets = [s('crunch'), s('bench', 'normal', 'b'), s('bench', 'normal', 'c'), s('crunch', 'normal', 'd'), s('bench', 'normal', 'e')];
    const ids = coreWorkoutIds(sets, look, [
      { id: 'a', name: 'X' },
      { id: 'b', name: 'X', is_core: true },
      { id: 'c', name: 'Core', is_core: null },
      { id: 'd', name: 'Core', is_core: false },
      { id: 'e', name: 'X' },
    ]);
    expect([...ids].sort()).toEqual(['a', 'b', 'c']);
    expect(splitWorkoutCounts([{ id: 'a' }, { id: 'e' }], ids)).toEqual({ gym: 1, core: 1 });
    expect([...coreWorkoutIds(sets, look)].sort()).toEqual(['a', 'd']);
  });
});
