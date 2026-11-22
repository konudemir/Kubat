import { ALL_BUILTIN_EXERCISES as BUILTIN_EXERCISES } from '../../data';
import { EXERCISE_FIGURES } from '../poses';
import { framePoints, skeleton, GROUND, VIEW_H, VIEW_W } from '../skeleton';

describe('exercise figures', () => {
  it('exist (start + end) for every bundled exercise', () => {
    for (const e of BUILTIN_EXERCISES) expect(EXERCISE_FIGURES[e.id] ? e.id : `missing figure: ${e.id}`).toBe(e.id);
    expect(Object.keys(EXERCISE_FIGURES).sort()).toEqual(BUILTIN_EXERCISES.map((e) => e.id).sort());
  });

  it('stay inside the picture in every frame', () => {
    for (const [id, frames] of Object.entries(EXERCISE_FIGURES)) {
      for (const f of frames) {
        for (const [x, y] of framePoints(f)) {
          const ok = x >= 0 && x <= VIEW_W && y >= 0 && y <= VIEW_H;
          expect(ok ? 'inside' : `${id}: point ${x},${y} outside`).toBe('inside');
        }
      }
    }
  });

  it('stands on the ground when no hip height is given', () => {
    const s = skeleton({ x: 100, torso: 0, arm: [180, 180], leg: [180, 180] });
    expect(Math.max(s.ankle[1], s.toe[1])).toBeCloseTo(GROUND - 1.5, 0);
    expect(s.shoulder[0]).toBe(100);
    expect(s.shoulder[1]).toBeLessThan(s.hip[1]);
  });
});
