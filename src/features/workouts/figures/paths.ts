import { frameShapes, type Frame, type Pt, type Shape } from './skeleton';

export type FigureTone = Shape['tone'];
/** One filled outline to draw. */
export type FigurePath = { d: string; tone: FigureTone };

const n = (x: number) => Math.round(x * 100) / 100;

/** Outline of a thick line with round ends (always clockwise, so overlapping parts merge). */
function capsule(a: Pt, b: Pt, width: number): string {
  const r = width / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 0.01) return disc(a, r);
  const px = (-(b[1] - a[1]) / len) * r;
  const py = ((b[0] - a[0]) / len) * r;
  return `M${n(a[0] + px)} ${n(a[1] + py)}A${n(r)} ${n(r)} 0 0 1 ${n(a[0] - px)} ${n(a[1] - py)}L${n(b[0] - px)} ${n(b[1] - py)}A${n(r)} ${n(r)} 0 0 1 ${n(b[0] + px)} ${n(b[1] + py)}Z`;
}

function disc(c: Pt, r: number, sweep: 0 | 1 = 1): string {
  return `M${n(c[0] - r)} ${n(c[1])}A${n(r)} ${n(r)} 0 0 ${sweep} ${n(c[0] + r)} ${n(c[1])}A${n(r)} ${n(r)} 0 0 ${sweep} ${n(c[0] - r)} ${n(c[1])}Z`;
}

function outline(s: Shape): string {
  if (s.type === 'line') return capsule(s.from, s.to, s.width);
  // An empty circle is a 2-wide ring: the inner edge runs the other way and cuts the hole.
  return s.fill ? disc(s.at, s.r) : disc(s.at, s.r + 1) + disc(s.at, s.r - 1, 0);
}

/**
 * The frame as a handful of filled paths (pure, tested): neighbours of the same
 * color become one path. Every path is a native view, so ~6 instead of ~25 per
 * picture is what keeps the exercise list and the moving figure smooth.
 */
export function figurePaths(frame: Frame): FigurePath[] {
  const out: FigurePath[] = [];
  for (const s of frameShapes(frame)) {
    const last = out[out.length - 1];
    if (last && last.tone === s.tone) last.d += outline(s);
    else out.push({ d: outline(s), tone: s.tone });
  }
  return out;
}
