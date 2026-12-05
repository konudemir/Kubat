import { projectBody } from '../body3d';
import { BODY_PARTS } from '../bodyModel';
import { BODY_MUSCLES } from '../regions';

const nums = (pts: string) => pts.split(' ').flatMap((p) => p.split(',').map(Number));
const shown = (deg: number) => new Set(projectBody(deg).flatMap((i) => (i.kind === 'patch' ? [i.muscle] : [])));

describe('3D body', () => {
  it('draws every muscle region somewhere on the body (besides the unscored ones)', () => {
    const drawn = new Set(BODY_PARTS.flatMap((p) => p.patches.map((x) => x.muscle)));
    expect([...BODY_MUSCLES].filter((m) => !drawn.has(m))).toEqual([]);
  });

  it('projects to finite points inside the view at every angle', () => {
    for (let deg = 0; deg < 360; deg += 15) {
      for (const it of projectBody(deg)) {
        const v = nums(it.kind === 'part' ? it.outline : it.points);
        expect(v.every(Number.isFinite)).toBe(true);
        for (let i = 0; i < v.length; i += 2) {
          expect(Math.abs(v[i])).toBeLessThanOrEqual(32);
          expect(v[i + 1]).toBeGreaterThanOrEqual(-1);
          expect(v[i + 1]).toBeLessThanOrEqual(177);
        }
        if (it.kind === 'patch') expect(it.light).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('shows the front muscles from the front and the back muscles from the back', () => {
    const front = shown(0);
    const back = shown(180);
    for (const m of ['chest', 'upperChest', 'abs', 'quads', 'biceps', 'frontDelts'] as const) {
      expect(front.has(m)).toBe(true);
      expect(back.has(m)).toBe(false);
    }
    for (const m of ['lats', 'midBack', 'lowerBack', 'glutes', 'hamstrings', 'calves', 'triceps', 'rearDelts'] as const) {
      expect(back.has(m)).toBe(true);
      expect(front.has(m)).toBe(false);
    }
  });

  it('paints near parts last: at 90° the right arm is in front of the torso, the left one behind', () => {
    const keys = projectBody(90).flatMap((i) => (i.kind === 'part' ? [i.key] : []));
    expect(keys.indexOf('upperArmL')).toBeLessThan(keys.indexOf('torsoL'));
    expect(keys.indexOf('upperArmR')).toBeGreaterThan(keys.indexOf('torsoL'));
  });
});
