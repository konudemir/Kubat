import { figurePaths } from '../paths';
import { EXERCISE_FIGURES } from '../poses';
import { frameShapes } from '../skeleton';

const frames = Object.values(EXERCISE_FIGURES).flat();

it('draws every shape, in order, with far fewer native views', () => {
  let shapes = 0;
  let paths = 0;
  for (const f of frames) {
    const s = frameShapes(f);
    const p = figurePaths(f);
    const order = s.map((x) => x.tone).filter((x, i, a) => x !== a[i - 1]);
    expect(p.map((x) => x.tone)).toEqual(order);
    // one outline per shape, two for a ring
    expect(p.reduce((n, x) => n + x.d.split('M').length - 1, 0)).toBe(s.length + s.filter((x) => x.type === 'circle' && !x.fill).length);
    shapes += s.length;
    paths += p.length;
  }
  expect(paths).toBeLessThan(shapes / 2);
});

it('writes only finite numbers', () => {
  for (const f of frames) for (const p of figurePaths(f)) expect(p.d).not.toMatch(/NaN|Infinity|e-/);
});
