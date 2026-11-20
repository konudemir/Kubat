import { monotonePath, nearestIndex, niceRange } from '../chart';

describe('niceRange', () => {
  it('pads the range', () => {
    const [a, b] = niceRange(70, 80);
    expect(a).toBeLessThan(70);
    expect(b).toBeGreaterThan(80);
  });
  it('handles flat and invalid data', () => {
    expect(niceRange(80, 80)).toEqual([76, 84]);
    expect(niceRange(0, 0)).toEqual([-1, 1]);
    expect(niceRange(NaN, 3)).toEqual([0, 1]);
  });
});

describe('monotonePath', () => {
  it('handles 0, 1, 2 points', () => {
    expect(monotonePath([])).toBe('');
    expect(monotonePath([{ x: 1, y: 2 }])).toBe('M1,2');
    expect(monotonePath([{ x: 0, y: 0 }, { x: 10, y: 5 }])).toBe('M0,0 L10,5');
  });
  it('builds cubic segments that start and end on the data', () => {
    const d = monotonePath([{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 10 }]);
    expect(d.startsWith('M0,10 C')).toBe(true);
    expect(d.endsWith(' 20,10')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(2);
  });
  it('does not overshoot on a local extremum (flat tangent)', () => {
    // middle point is a peak -> tangent 0 -> control points share its y
    const d = monotonePath([{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 10 }]);
    const nums = d.replace(/[MC]/g, ' ').trim().split(/[\s,]+/).map(Number);
    const ys = nums.filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(10);
  });
});

describe('nearestIndex', () => {
  it('finds the closest x', () => {
    const xs = [0, 10, 20, 30];
    expect(nearestIndex(xs, -5)).toBe(0);
    expect(nearestIndex(xs, 4)).toBe(0);
    expect(nearestIndex(xs, 6)).toBe(1);
    expect(nearestIndex(xs, 26)).toBe(3);
    expect(nearestIndex(xs, 99)).toBe(3);
    expect(nearestIndex([], 5)).toBe(-1);
    expect(nearestIndex([7], 100)).toBe(0);
  });
});
