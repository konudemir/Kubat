import { coverage, muscleGaps, muscleTone, MUSCLE_IMPORTANCE } from '../importance';
import { BODY_MUSCLES } from '../regions';
import type { MuscleScore } from '../stimulus';

const score = (muscle: MuscleScore['muscle'], perWeek: number, level: MuscleScore['level']): MuscleScore => ({
  muscle,
  sets: perWeek,
  perWeek,
  days: 0,
  frequency: 0,
  level,
  stimulus: 0,
  contributors: [],
});

describe('muscle importance and coloring', () => {
  it('every region has an importance', () => {
    expect(BODY_MUSCLES.every((m) => MUSCLE_IMPORTANCE[m])).toBe(true);
  });

  it('missed = red (stronger for key muscles), barely = amber, trained = workouts color', () => {
    const key = muscleTone(0, 1)!;
    const minor = muscleTone(0, 0.3)!;
    expect(key.color).toBe('danger');
    expect(key.opacity).toBeGreaterThan(minor.opacity);
    expect(muscleTone(0, 0)).toBeNull();
    expect(muscleTone(1, 1)!.color).toBe('warning');
    expect([2, 3, 4].map((l) => muscleTone(l as 2 | 3 | 4, 1)!.color)).toEqual(['workouts', 'workouts', 'workouts']);
    expect(muscleTone(4, 1)!.opacity).toBeGreaterThan(muscleTone(2, 1)!.opacity);
  });

  it('gaps: key muscles first, the neck never', () => {
    const gaps = muscleGaps([score('forearms', 0, 0), score('quads', 2, 1), score('hamstrings', 0, 0), score('neck', 0, 0), score('chest', 12, 3)]);
    expect(gaps.map((g) => g.muscle)).toEqual(['hamstrings', 'quads', 'forearms']);
  });

  it('coverage weighs muscles by importance, capped at 4 sets', () => {
    expect(coverage([score('quads', 8, 2), score('forearms', 0, 0)])).toBeCloseTo(1 / 1.3, 3);
    expect(coverage([score('quads', 2, 1)])).toBe(0.5);
    expect(coverage([score('neck', 0, 0)])).toBe(0);
  });
});
