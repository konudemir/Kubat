import { EQUIPMENT, MUSCLES } from '../taxonomy';
import { EXERCISE_FIGURES } from '../../figures/poses';
import { ALL_BUILTIN_EXERCISES } from '..';
import { BODY_MUSCLES, taxonomyFromWeights } from '@/features/muscles/logic/regions';
import { MUSCLE_WEIGHTS } from '../weights';

describe('exercise library', () => {
  it('has a broad set of unique exercises', () => {
    const ids = ALL_BUILTIN_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(90);
    const names = ALL_BUILTIN_EXERCISES.map((e) => e.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it('every exercise is fully written: steps, cues, mistakes, valid muscles and equipment, a figure', () => {
    for (const e of ALL_BUILTIN_EXERCISES) {
      const problems: string[] = [];
      if (e.instructions.length < 3) problems.push('instructions');
      if ((e.tips?.length ?? 0) < 2) problems.push('tips');
      if ((e.mistakes?.length ?? 0) < 1) problems.push('mistakes');
      if (!e.primaryMuscles.length) problems.push('primary muscle');
      for (const m of [...e.primaryMuscles, ...e.secondaryMuscles]) if (!MUSCLES.includes(m)) problems.push(`muscle ${m}`);
      if (!EQUIPMENT.includes(e.equipment)) problems.push(`equipment ${e.equipment}`);
      if (!EXERCISE_FIGURES[e.id]) problems.push('figure');
      expect(problems.length ? `${e.id}: ${problems.join(', ')}` : 'ok').toBe('ok');
    }
  });

  it('covers every tracking type and the main muscle groups', () => {
    const tr = new Set(ALL_BUILTIN_EXERCISES.map((e) => e.tracking ?? 'weight_reps'));
    expect([...tr].sort()).toEqual(['bodyweight', 'cardio', 'duration', 'weight_reps']);
    for (const m of ['chest', 'lats', 'middle back', 'shoulders', 'biceps', 'triceps', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'abdominals']) {
      expect(ALL_BUILTIN_EXERCISES.filter((e) => e.primaryMuscles.includes(m)).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('every exercise has muscle weights, and its primary/secondary lists follow from them', () => {
    expect(Object.keys(MUSCLE_WEIGHTS).sort()).toEqual(ALL_BUILTIN_EXERCISES.map((e) => e.id).sort());
    for (const e of ALL_BUILTIN_EXERCISES) {
      const w = MUSCLE_WEIGHTS[e.id];
      for (const [k, v] of Object.entries(w)) {
        expect(`${e.id} ${k}`).toBe(BODY_MUSCLES.includes(k as never) ? `${e.id} ${k}` : 'unknown region');
        expect(v).toBeGreaterThanOrEqual(0.2);
        expect(v).toBeLessThanOrEqual(1);
      }
      const d = taxonomyFromWeights(w);
      expect({ id: e.id, p: [...e.primaryMuscles].sort(), s: [...e.secondaryMuscles].sort() }).toEqual({ id: e.id, p: [...d.primary].sort(), s: [...d.secondary].sort() });
    }
  });
});
