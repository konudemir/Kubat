import { readFileSync } from 'fs';
import { join } from 'path';

import bull from '../../../assets/brand/bull.json';
import { brandColors } from '../tokens';

describe('Kubat the Bull', () => {
  it('icon script and in-app mark use the same colors', () => {
    const script = readFileSync(join(__dirname, '../../../scripts/brand-svg.mjs'), 'utf8');
    for (const [k, v] of Object.entries(brandColors)) expect({ k, inScript: script.includes(`${k}: '${v}'`) }).toEqual({ k, inScript: true });
  });
  it('adaptive foreground stays inside the 66/108 safe zone', () => {
    const scale = Number(/ADAPTIVE_SCALE = ([\d.]+)/.exec(readFileSync(join(__dirname, '../../../scripts/generate-icons.mjs'), 'utf8'))?.[1]);
    const [cx, cy] = bull.center;
    // Horn tips (path end points) + half the stroke are the farthest points from the center.
    const tips = bull.horns.map((d) => d.trim().split(/\s+/).slice(-2).map(Number));
    const far = Math.max(...tips.map(([x, y]) => Math.hypot(x - cx, y - cy) + bull.hornWidth / 2));
    expect(far * scale).toBeLessThan(33);
  });
});
