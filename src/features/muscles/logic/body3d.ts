/**
 * Projects the 3D body (bodyModel.ts) for a turn angle φ around the vertical axis
 * (pure, tested). Orthographic view from the front at φ = 0; φ = 180 shows the back.
 * Only the half of each tube that faces the viewer is drawn; parts are painted
 * back to front. Output = SVG polygon point strings + a light value per muscle patch
 * (Lambert shading: surfaces turning away get darker, which is what reads as 3D).
 */
import { BODY_PARTS, type Knot, type Part, type PatchPoint } from './bodyModel';
import type { BodyMuscle } from './regions';

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const STEP = 2;

export type DrawPart = { kind: 'part'; key: string; outline: string; inner: string };
export type DrawPatch = { kind: 'patch'; key: string; muscle: BodyMuscle; points: string; light: number };
export type DrawItem = DrawPart | DrawPatch;

type Section = { a: number; b: number; cx: number; cz: number };

function sectionAt(knots: Knot[], y: number, side: 1 | -1): Section {
  let i = 0;
  while (i < knots.length - 2 && y > knots[i + 1].y) i++;
  const k0 = knots[i];
  const k1 = knots[i + 1] ?? k0;
  const f = k1.y === k0.y ? 0 : Math.min(1, Math.max(0, (y - k0.y) / (k1.y - k0.y)));
  const lerp = (p: number, q: number) => p + (q - p) * f;
  return { a: lerp(k0.a, k1.a), b: lerp(k0.b, k1.b), cx: side * lerp(k0.cx ?? 0, k1.cx ?? 0), cz: lerp(k0.cz ?? 0, k1.cz ?? 0) };
}

/** Heights to sample between y0 and y1: the given ones plus steps of ≤ STEP. */
function sampleYs(marks: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < marks.length - 1; i++) {
    const n = Math.max(1, Math.ceil((marks[i + 1] - marks[i]) / STEP));
    for (let j = 0; j < n; j++) out.push(marks[i] + ((marks[i + 1] - marks[i]) * j) / n);
  }
  out.push(marks[marks.length - 1]);
  return out;
}

const fmt = (x: number, y: number) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;

/** Screen x of a surface point at angle θ (radians). */
function screenX(s: Section, th: number, cos: number, sin: number): number {
  const x = s.cx + s.a * Math.cos(th);
  const z = s.cz + s.b * Math.sin(th);
  return x * cos + z * sin;
}

/** Facing-the-viewer amount (0–1) of the surface normal at θ. */
function facing(s: Section, th: number, cos: number, sin: number): number {
  const nx = Math.cos(th) / s.a;
  const nz = Math.sin(th) / s.b;
  const len = Math.hypot(nx, nz) || 1;
  return Math.max(0, (-nx * sin + nz * cos) / len);
}

/** Silhouette of a part: its widest projected extent at every height (scale < 1 = the lighter inner band). */
function partOutline(part: Part, side: 1 | -1, cos: number, sin: number, scale: number): string {
  const ys = sampleYs(part.knots.map((k) => k.y));
  const left: string[] = [];
  const right: string[] = [];
  for (const y of ys) {
    const s = sectionAt(part.knots, y, side);
    const w = Math.sqrt(s.a * s.a * cos * cos + s.b * s.b * sin * sin) * scale;
    const c = s.cx * cos + s.cz * sin;
    left.push(fmt(c - w, y));
    right.unshift(fmt(c + w, y));
  }
  return [...left, ...right].join(' ');
}

/** Corners of a [θ, y] outline with points added every ≤ 6° / ≤ 2 units, so it bends with the surface. */
function densify(shape: PatchPoint[]): PatchPoint[] {
  const out: PatchPoint[] = [];
  for (let i = 0; i < shape.length; i++) {
    const [t0, y0] = shape[i];
    const [t1, y1] = shape[(i + 1) % shape.length];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(t1 - t0) / 6, Math.abs(y1 - y0) / STEP)));
    for (let j = 0; j < n; j++) out.push([t0 + ((t1 - t0) * j) / n, y0 + ((y1 - y0) * j) / n]);
  }
  return out;
}

type UV = [number, number];

/** Sutherland–Hodgman: keeps the part of a polygon with u ≥ lo (keep = 1) or u ≤ hi (keep = −1). */
function clipU(poly: UV[], edge: number, keep: 1 | -1): UV[] {
  const out: UV[] = [];
  const inside = (p: UV) => (p[0] - edge) * keep >= 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const pi = inside(p);
    const qi = inside(q);
    if (pi) out.push(p);
    if (pi !== qi) {
      const f = (edge - p[0]) / (q[0] - p[0]);
      out.push([edge, p[1] + (q[1] - p[1]) * f]);
    }
  }
  return out;
}

/**
 * A muscle outline projected at the current angle, clipped to the half of the tube
 * that faces the viewer (in surface coordinates u = θ − α, visible for 0 ≤ u ≤ π).
 * Null when nothing of it is visible.
 */
function patchPolygon(part: Part, side: 1 | -1, shape: PatchPoint[], cos: number, sin: number): { points: string; light: number } | null {
  const y0 = part.knots[0].y;
  const y1 = part.knots[part.knots.length - 1].y;
  const clampY = (y: number) => Math.min(y1, Math.max(y0, y));
  const alphaAt = (y: number) => {
    const s = sectionAt(part.knots, clampY(y), side);
    return Math.atan2(s.b * sin, s.a * cos);
  };
  const pts = densify(shape).map(([deg, y]): UV => [(side === -1 ? 180 - deg : deg) * RAD - alphaAt(y), y]);
  // Shift by whole turns so the outline's middle sits within half a turn of the visible band's centre.
  const mid = pts.reduce((sum, p) => sum + p[0], 0) / pts.length;
  const k = Math.round((Math.PI / 2 - mid) / TAU) * TAU;
  let poly = pts.map(([u, y]): UV => [u + k, y]);
  poly = clipU(clipU(poly, 0, 1), Math.PI, -1);
  if (poly.length < 3) return null;
  let light = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  const out = poly.map(([u, yy]) => {
    const y = clampY(yy);
    const s = sectionAt(part.knots, y, side);
    const th = u + alphaAt(y);
    const x = screenX(s, th, cos, sin);
    light += facing(s, th, cos, sin);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    return fmt(x, y);
  });
  if (maxX - minX < 0.3) return null;
  return { points: out.join(' '), light: light / poly.length };
}

/** Everything to draw at turn angle `deg`, back to front. */
export function projectBody(deg: number): DrawItem[] {
  const phi = deg * RAD;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const placed: { depth: number; items: DrawItem[] }[] = [];
  for (const part of BODY_PARTS) {
    for (const side of part.mirror ? ([1, -1] as const) : ([1] as const)) {
      const mid = sectionAt(part.knots, (part.knots[0].y + part.knots[part.knots.length - 1].y) / 2, side);
      const depth = -mid.cx * sin + mid.cz * cos + part.bias;
      const key = `${part.id}${side === 1 ? 'L' : 'R'}`;
      const items: DrawItem[] = [{ kind: 'part', key, outline: partOutline(part, side, cos, sin, 1), inner: partOutline(part, side, cos, sin, 0.72) }];
      part.patches.forEach((p, i) => {
        const sides: (1 | -1)[] = p.mirror ? [1, -1] : [side];
        for (const ps of sides) {
          const poly = patchPolygon(part, ps === side ? side : ps, p.shape, cos, sin);
          if (poly) items.push({ kind: 'patch', key: `${key}-${i}${ps === 1 ? 'l' : 'r'}`, muscle: p.muscle, ...poly });
        }
      });
      placed.push({ depth, items });
    }
  }
  placed.sort((p, q) => p.depth - q.depth);
  return placed.flatMap((p) => p.items);
}
