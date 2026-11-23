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

describe('smooth animation between frames', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { blendFrames, framePoints, skeleton, VIEW_W, VIEW_H } = require('../skeleton') as typeof import('../skeleton');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { EXERCISE_FIGURES } = require('../poses') as typeof import('../poses');
  it('starts and ends exactly on the two poses and stays inside the view in between', () => {
    for (const [id, [a, b]] of Object.entries(EXERCISE_FIGURES)) {
      const near = (p: number[], q: number[]) => Math.abs(p[0] - q[0]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5;
      expect(near(skeleton(blendFrames(a, b, 0).pose).hand, skeleton(a.pose).hand)).toBe(true);
      expect(near(skeleton(blendFrames(a, b, 1).pose).hand, skeleton(b.pose).hand)).toBe(true);
      for (const tt of [0.25, 0.5, 0.75]) {
        const out = framePoints(blendFrames(a, b, tt)).filter(([x, y]) => x < -2 || x > VIEW_W + 2 || y < -2 || y > VIEW_H + 2);
        if (out.length) throw new Error(`${id} at ${tt}: ${JSON.stringify(out[0])}`);
      }
    }
  });
});
