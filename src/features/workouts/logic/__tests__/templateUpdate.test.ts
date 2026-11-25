import { applyValues, doneExercises, templateWouldChange, type TplExercise } from '../templateUpdate';

const ex = (id: string, sets: [number, number][]): TplExercise => ({ exerciseId: id, name: id, restSeconds: 90, notes: '', supersetId: null, sets: sets.map(([w, r]) => ({ weight_kg: w, reps: r, type: 'normal' })) });

describe('templateUpdate', () => {
  const tpl = [ex('bench', [[60, 8], [60, 8]]), ex('ohp', [[40, 8]])];

  it('doneExercises keeps only done sets and drops empty exercises', () => {
    const w = {
      exercises: [
        { id: 'a', exerciseId: 'bench', name: 'Bench', notes: '', restSeconds: 90, sets: [
          { id: '1', weightKg: 70, reps: 6, done: true, type: 'normal' as const },
          { id: '2', weightKg: 70, reps: 6, done: false, type: 'normal' as const },
        ] },
        { id: 'b', exerciseId: 'ohp', name: 'OHP', notes: '', restSeconds: 90, sets: [{ id: '3', weightKg: 40, reps: 8, done: false, type: 'normal' as const }] },
      ],
    };
    const d = doneExercises(w as never);
    expect(d).toHaveLength(1);
    expect(d[0].sets).toEqual([{ weight_kg: 70, reps: 6, type: 'normal', duration_seconds: null, distance_m: null }]);
  });

  it('applyValues updates matched exercises only and keeps the template list', () => {
    const out = applyValues(tpl, [ex('bench', [[70, 6]]), ex('dips', [[0, 10]])]);
    expect(out.map((e) => e.exerciseId)).toEqual(['bench', 'ohp']);
    expect(out[0].sets[0].weight_kg).toBe(70);
    expect(out[1]).toBe(tpl[1]);
  });

  it('templateWouldChange', () => {
    expect(templateWouldChange(tpl, tpl)).toBe(false);
    expect(templateWouldChange(tpl, [ex('bench', [[60, 8], [60, 8]])])).toBe(true);
    expect(templateWouldChange(tpl, [])).toBe(false);
  });
});
