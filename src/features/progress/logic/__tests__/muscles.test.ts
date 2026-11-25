import { setsPerMuscle } from '../muscles';

const lib: Record<string, { primaryMuscles: string[]; secondaryMuscles: string[] }> = {
  bench: { primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'shoulders'] },
  pushdown: { primaryMuscles: ['triceps'], secondaryMuscles: [] },
};

describe('setsPerMuscle', () => {
  it('counts primary 1, secondary ½, skips warm-ups and unknown exercises', () => {
    const r = setsPerMuscle(
      [
        { exercise_id: 'bench', set_type: 'normal' },
        { exercise_id: 'bench', set_type: 'normal' },
        { exercise_id: 'bench', set_type: 'warmup' },
        { exercise_id: 'pushdown', set_type: 'drop' },
        { exercise_id: 'nope', set_type: 'normal' },
      ],
      (id) => lib[id],
      14,
    );
    expect(r).toEqual([
      { muscle: 'chest', sets: 2, perWeek: 1 },
      { muscle: 'triceps', sets: 2, perWeek: 1 },
      { muscle: 'shoulders', sets: 1, perWeek: 0.5 },
    ]);
  });
  it('short ranges count as one week', () => expect(setsPerMuscle([{ exercise_id: 'pushdown', set_type: 'normal' }], (id) => lib[id], 3)[0].perWeek).toBe(1));
  it('skips undone sets', () => expect(setsPerMuscle([{ exercise_id: 'pushdown', set_type: 'normal', done: false }], (id) => lib[id], 7)).toEqual([]));
});
