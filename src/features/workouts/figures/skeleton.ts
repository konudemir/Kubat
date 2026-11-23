/**
 * Exercise figures drawn in code (pure geometry, tested). Replaces the old
 * third-party photos (unclear licence). A side-view stick figure facing right,
 * posed by absolute segment angles in degrees: 0 = up, 90 = forward (right),
 * 180 = down, -90 = back (left). viewBox 200 × 150, ground at y = GROUND.
 */
export const VIEW_W = 200;
export const VIEW_H = 150;
export const GROUND = 140;

export const LEN = { torso: 34, neck: 3, head: 7, upperArm: 20, forearm: 18, thigh: 26, shin: 26, foot: 8 } as const;

export type Pt = [number, number];

export type Pose = {
  /** Hip x. */
  x: number;
  /** Hip y; omitted = put the lowest foot point on the ground. */
  y?: number;
  torso: number;
  arm: [number, number];
  leg: [number, number];
  /** Second (far-side) limbs, drawn lighter; default = same as the near side (hidden behind it). */
  farArm?: [number, number];
  farLeg?: [number, number];
  /** Foot angle; default perpendicular to the shin (toes forward). */
  foot?: number;
  farFoot?: number;
};

export type Prop =
  | { kind: 'barbell'; at?: 'hand' | 'shoulder' | 'hip' | 'chest' }
  | { kind: 'kettlebell' }
  | { kind: 'box'; from: Pt; to: Pt }
  | { kind: 'wheel'; at: Pt; r: number }
  | { kind: 'line'; from: Pt; to: Pt }
  | { kind: 'rope' }
  | { kind: 'dumbbell' }
  | { kind: 'bench'; from: Pt; to: Pt; legs?: boolean }
  | { kind: 'bar'; y: number; x?: number }
  | { kind: 'cable'; to: Pt }
  | { kind: 'pad'; at: 'ankle' | 'knee'; angle: number }
  | { kind: 'platform'; angle: number };

export type Frame = { pose: Pose; props?: Prop[] };

export type Segment = { from: Pt; to: Pt; far?: boolean };

export type Skeleton = {
  hip: Pt;
  shoulder: Pt;
  head: Pt;
  elbow: Pt;
  hand: Pt;
  knee: Pt;
  ankle: Pt;
  toe: Pt;
  farElbow: Pt;
  farHand: Pt;
  farKnee: Pt;
  farAnkle: Pt;
  farToe: Pt;
  segments: Segment[];
};

const rad = (d: number) => (d * Math.PI) / 180;
export const step = (p: Pt, angle: number, len: number): Pt => [p[0] + len * Math.sin(rad(angle)), p[1] - len * Math.cos(rad(angle))];
const r1 = (p: Pt): Pt => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];

function limbsFrom(hip: Pt, pose: Pose) {
  const shoulder = step(hip, pose.torso, LEN.torso);
  const head = step(shoulder, pose.torso, LEN.neck + LEN.head);
  const [ua, fa] = pose.arm;
  const [fua, ffa] = pose.farArm ?? pose.arm;
  const [th, sh] = pose.leg;
  const [fth, fsh] = pose.farLeg ?? pose.leg;
  const elbow = step(shoulder, ua, LEN.upperArm);
  const hand = step(elbow, fa, LEN.forearm);
  const farElbow = step(shoulder, fua, LEN.upperArm);
  const farHand = step(farElbow, ffa, LEN.forearm);
  const knee = step(hip, th, LEN.thigh);
  const ankle = step(knee, sh, LEN.shin);
  const toe = step(ankle, pose.foot ?? sh - 90, LEN.foot);
  const farKnee = step(hip, fth, LEN.thigh);
  const farAnkle = step(farKnee, fsh, LEN.shin);
  const farToe = step(farAnkle, pose.farFoot ?? pose.foot ?? fsh - 90, LEN.foot);
  return { shoulder, head, elbow, hand, farElbow, farHand, knee, ankle, toe, farKnee, farAnkle, farToe };
}

/** Joint positions for a pose (hip y solved so the lowest foot point touches the ground when y is omitted). */
export function skeleton(pose: Pose): Skeleton {
  let hip: Pt = [pose.x, pose.y ?? 0];
  if (pose.y === undefined) {
    const l = limbsFrom(hip, pose);
    const lowest = Math.max(l.ankle[1], l.toe[1], l.farAnkle[1], l.farToe[1]);
    hip = [pose.x, GROUND - 1.5 - lowest];
  }
  const j = limbsFrom(hip, pose);
  const segments: Segment[] = [
    { from: hip, to: j.farKnee, far: true },
    { from: j.farKnee, to: j.farAnkle, far: true },
    { from: j.farAnkle, to: j.farToe, far: true },
    { from: j.shoulder, to: j.farElbow, far: true },
    { from: j.farElbow, to: j.farHand, far: true },
    { from: hip, to: j.shoulder },
    { from: hip, to: j.knee },
    { from: j.knee, to: j.ankle },
    { from: j.ankle, to: j.toe },
    { from: j.shoulder, to: j.elbow },
    { from: j.elbow, to: j.hand },
  ].map((s) => ({ ...s, from: r1(s.from), to: r1(s.to) }));
  return {
    hip: r1(hip),
    shoulder: r1(j.shoulder),
    head: r1(j.head),
    elbow: r1(j.elbow),
    hand: r1(j.hand),
    knee: r1(j.knee),
    ankle: r1(j.ankle),
    toe: r1(j.toe),
    farElbow: r1(j.farElbow),
    farHand: r1(j.farHand),
    farKnee: r1(j.farKnee),
    farAnkle: r1(j.farAnkle),
    farToe: r1(j.farToe),
    segments,
  };
}

/** Shapes to draw for one frame (pure; rendered by ExerciseFigure, checked by tests). */
export type Shape =
  | { type: 'line'; from: Pt; to: Pt; width: number; tone: 'body' | 'far' | 'gear' | 'cable' | 'gap' }
  | { type: 'circle'; at: Pt; r: number; tone: 'body' | 'far' | 'gear' | 'hub'; fill: boolean };

export const STROKE = { body: 6, gear: 5, bar: 3, cable: 1.5 } as const;

/**
 * Body part thickness (a solid "mannequin" instead of a stick figure): each
 * segment is a round-capped capsule, thicker near the body. A thin outline in
 * the background color ("gap") separates near limbs from the torso.
 */
export const BODY_W = { torso: 14, upperArm: 7.5, forearm: 6, thigh: 10.5, shin: 8, foot: 5, hand: 3.4, head: 7.6, gap: 1.8 } as const;

export function frameShapes(frame: Frame): Shape[] {
  const s = skeleton(frame.pose);
  const gear: Shape[] = [];
  const front: Shape[] = [];
  for (const p of frame.props ?? []) {
    if (p.kind === 'bench') {
      gear.push({ type: 'line', from: p.from, to: p.to, width: STROKE.gear + 2, tone: 'gear' });
      if (p.legs !== false) {
        for (const end of [p.from, p.to]) gear.push({ type: 'line', from: end, to: [end[0], GROUND], width: STROKE.bar, tone: 'gear' });
      }
    } else if (p.kind === 'bar') {
      const x = p.x ?? s.hand[0];
      gear.push({ type: 'line', from: [x - 30, p.y], to: [x + 30, p.y], width: STROKE.bar + 1, tone: 'gear' });
    } else if (p.kind === 'cable') {
      gear.push({ type: 'line', from: s.hand, to: p.to, width: STROKE.cable, tone: 'cable' });
      gear.push({ type: 'circle', at: p.to, r: 4, tone: 'gear', fill: false });
    } else if (p.kind === 'pad') {
      const at = p.at === 'ankle' ? s.ankle : s.knee;
      gear.push({ type: 'line', from: step(at, p.angle, 7), to: step(at, p.angle + 180, 7), width: STROKE.gear + 3, tone: 'gear' });
    } else if (p.kind === 'platform') {
      gear.push({ type: 'line', from: step(s.ankle, p.angle, 14), to: step(s.ankle, p.angle + 180, 14), width: STROKE.gear, tone: 'gear' });
    } else if (p.kind === 'box') {
      const [a, b] = [p.from, p.to];
      for (const [f, t] of [
        [[a[0], a[1]], [b[0], a[1]]],
        [[b[0], a[1]], [b[0], b[1]]],
        [[b[0], b[1]], [a[0], b[1]]],
        [[a[0], b[1]], [a[0], a[1]]],
      ] as [Pt, Pt][])
        gear.push({ type: 'line', from: f, to: t, width: STROKE.bar, tone: 'gear' });
    } else if (p.kind === 'wheel') {
      gear.push({ type: 'circle', at: p.at, r: p.r, tone: 'gear', fill: false });
    } else if (p.kind === 'line') {
      gear.push({ type: 'line', from: p.from, to: p.to, width: STROKE.bar, tone: 'gear' });
    } else if (p.kind === 'rope') {
      const mid: Pt = [s.hip[0], GROUND + 2];
      gear.push({ type: 'line', from: s.hand, to: mid, width: STROKE.cable, tone: 'cable' });
      gear.push({ type: 'line', from: s.farHand, to: mid, width: STROKE.cable, tone: 'cable' });
    } else if (p.kind === 'kettlebell') {
      front.push({ type: 'circle', at: r1([s.hand[0], s.hand[1] + 7]), r: 6, tone: 'gear', fill: true });
      front.push({ type: 'line', from: s.hand, to: r1([s.hand[0], s.hand[1] + 3]), width: STROKE.bar, tone: 'gear' });
    } else if (p.kind === 'barbell') {
      // On the back for squats: a little below and behind the shoulder, so the head stays visible.
      // Front rack: just in front of the shoulder.
      const at: Pt =
        p.at === 'shoulder' ? r1([s.shoulder[0] - 9, s.shoulder[1] + 4]) : p.at === 'chest' ? r1([s.shoulder[0] + 9, s.shoulder[1] + 2]) : p.at === 'hip' ? s.hip : s.hand;
      front.push({ type: 'circle', at, r: 11, tone: 'gear', fill: true });
      front.push({ type: 'circle', at, r: 2.5, tone: 'hub', fill: true });
    } else if (p.kind === 'dumbbell') {
      for (const h of [s.farHand, s.hand]) {
        front.push({ type: 'line', from: [h[0] - 5, h[1]], to: [h[0] + 5, h[1]], width: STROKE.bar, tone: 'gear' });
        front.push({ type: 'circle', at: [h[0] - 5, h[1]], r: 3.5, tone: 'gear', fill: true });
        front.push({ type: 'circle', at: [h[0] + 5, h[1]], r: 3.5, tone: 'gear', fill: true });
      }
    }
  }
  return [{ type: 'line', from: [8, GROUND + 3], to: [VIEW_W - 8, GROUND + 3], width: 1.5, tone: 'cable' }, ...gear, ...bodyShapes(s), ...front];
}

/** The mannequin: far limbs (lighter), torso + neck + head, then near limbs with a thin separating outline. */
function bodyShapes(s: Skeleton): Shape[] {
  const out: Shape[] = [];
  const limb = (from: Pt, to: Pt, width: number, tone: 'body' | 'far', gap = false) => {
    if (gap) out.push({ type: 'line', from, to, width: width + BODY_W.gap * 2, tone: 'gap' });
    out.push({ type: 'line', from, to, width, tone });
  };
  // far side (behind the torso)
  limb(s.hip, s.farKnee, BODY_W.thigh, 'far');
  limb(s.farKnee, s.farAnkle, BODY_W.shin, 'far');
  limb(s.farAnkle, s.farToe, BODY_W.foot, 'far');
  limb(s.shoulder, s.farElbow, BODY_W.upperArm, 'far');
  limb(s.farElbow, s.farHand, BODY_W.forearm, 'far');
  out.push({ type: 'circle', at: s.farHand, r: BODY_W.hand, tone: 'far', fill: true });
  // torso: chest wider than the waist (two overlapping capsules), neck, head
  const mid = r1([(s.hip[0] + s.shoulder[0]) / 2, (s.hip[1] + s.shoulder[1]) / 2]);
  const chest = r1([s.shoulder[0] + (s.hip[0] - s.shoulder[0]) * 0.18, s.shoulder[1] + (s.hip[1] - s.shoulder[1]) * 0.18]);
  limb(s.hip, mid, BODY_W.torso - 2, 'body');
  limb(mid, chest, BODY_W.torso + 1, 'body');
  limb(s.shoulder, s.head, 5, 'body');
  out.push({ type: 'circle', at: s.head, r: BODY_W.head, tone: 'body', fill: true });
  // near side (in front), outlined so the arm/leg reads over the torso
  limb(s.hip, s.knee, BODY_W.thigh, 'body');
  limb(s.knee, s.ankle, BODY_W.shin, 'body');
  limb(s.ankle, s.toe, BODY_W.foot, 'body');
  limb(s.shoulder, s.elbow, BODY_W.upperArm, 'body', true);
  limb(s.elbow, s.hand, BODY_W.forearm, 'body', true);
  out.push({ type: 'circle', at: s.hand, r: BODY_W.hand, tone: 'body', fill: true });
  return out;
}

/** Blend two poses (t = 0..1): angles take the short way round; hip height is resolved first so grounded poses stay grounded. */
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const n = (x: number, y: number) => x + (y - x) * t;
  const ang = (x: number, y: number) => {
    let d = ((y - x + 540) % 360) - 180;
    if (d === -180) d = 180;
    return x + d * t;
  };
  const pair = (x: [number, number], y: [number, number]): [number, number] => [ang(x[0], y[0]), ang(x[1], y[1])];
  const ha = skeleton(a).hip;
  const hb = skeleton(b).hip;
  const fa = a.foot ?? a.leg[1] - 90;
  const fb = b.foot ?? b.leg[1] - 90;
  const ffa = a.farFoot ?? a.foot ?? (a.farLeg ?? a.leg)[1] - 90;
  const ffb = b.farFoot ?? b.foot ?? (b.farLeg ?? b.leg)[1] - 90;
  const out: Pose = {
    x: n(ha[0], hb[0]),
    y: a.y === undefined && b.y === undefined ? undefined : n(ha[1], hb[1]),
    torso: ang(a.torso, b.torso),
    arm: pair(a.arm, b.arm),
    leg: pair(a.leg, b.leg),
    farArm: pair(a.farArm ?? a.arm, b.farArm ?? b.arm),
    farLeg: pair(a.farLeg ?? a.leg, b.farLeg ?? b.leg),
    foot: ang(fa, fb),
    farFoot: ang(ffa, ffb),
  };
  // Never let a foot sink through the floor halfway through a move.
  if (out.y !== undefined) {
    const low = (k: Skeleton) => Math.max(k.ankle[1], k.toe[1], k.farAnkle[1], k.farToe[1]);
    const limit = Math.max(GROUND - 1.5, low(skeleton(a)), low(skeleton(b)));
    const lowest = low(skeleton(out));
    if (lowest > limit) out.y -= lowest - limit;
  }
  return out;
}

/** Blend two frames: pose (blendPose) and props — matching props move with it, different ones switch halfway. */
export function blendFrames(a: Frame, b: Frame, t: number): Frame {
  const pa = a.props ?? [];
  const pb = b.props ?? [];
  const same = pa.length === pb.length && pa.every((p, i) => p.kind === pb[i].kind);
  const mix = (x: unknown, y: unknown): unknown =>
    typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : Array.isArray(x) && Array.isArray(y) ? x.map((v, i) => mix(v, y[i])) : t < 0.5 ? x : y;
  const props = same
    ? pa.map((p, i) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, mix(v, (pb[i] as Record<string, unknown>)[k])])) as Prop)
    : t < 0.5
      ? pa
      : pb;
  return { pose: blendPose(a.pose, b.pose, t), props };
}

/**
 * Crop (viewBox) that fits the figure and its equipment for all given frames,
 * padded and widened to the 4:3 picture shape, so the figure fills the frame
 * instead of floating small in the middle. Never larger than the full view.
 */
export function figureBox(frames: Frame[], pad = 10): [number, number, number, number] {
  const pts = frames.flatMap((f) => frameShapes(f).slice(1).flatMap((sh) => (sh.type === 'line' ? [sh.from, sh.to].map((p) => [p, sh.width / 2] as const) : [[sh.at, sh.r] as const])));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [[x, y], r] of pts) {
    x0 = Math.min(x0, x - r);
    y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r);
    y1 = Math.max(y1, y + r);
  }
  y1 = Math.max(y1, GROUND + 4);
  [x0, y0, x1, y1] = [x0 - pad, y0 - pad, x1 + pad, y1 + pad / 2];
  let w = x1 - x0;
  let h = y1 - y0;
  const ratio = VIEW_W / VIEW_H;
  if (w / h > ratio) {
    const nh = w / ratio;
    y0 -= nh - h; // grow upward: keep the floor at the bottom
    h = nh;
  } else {
    const nw = h * ratio;
    x0 -= (nw - w) / 2;
    w = nw;
  }
  if (w > VIEW_W) return [0, 0, VIEW_W, VIEW_H];
  return [Math.round(x0 * 10) / 10, Math.round(y0 * 10) / 10, Math.round(w * 10) / 10, Math.round(h * 10) / 10];
}

/** Every point of a frame (for bounds checks). */
export function framePoints(frame: Frame): Pt[] {
  return frameShapes(frame).flatMap((sh) => (sh.type === 'line' ? [sh.from, sh.to] : [[sh.at[0] - sh.r, sh.at[1] - sh.r] as Pt, [sh.at[0] + sh.r, sh.at[1] + sh.r] as Pt]));
}

/** Direction (our angle convention) from a to b. */
export function angleTo(a: Pt, b: Pt): number {
  return (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;
}

/**
 * Two-segment inverse kinematics: angles [first, second] so a limb starting at
 * `from` ends at `to` (or as close as it can reach). bend 1 = joint on the
 * clockwise side of the from→to line, -1 = counter-clockwise.
 */
export function ik(from: Pt, to: Pt, l1: number, l2: number, bend: 1 | -1): [number, number] {
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(to[0] - from[0], to[1] - from[1])));
  const base = angleTo(from, to);
  const alpha = (Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180) / Math.PI;
  const a1 = base + bend * alpha;
  const mid = step(from, a1, l1);
  return [Math.round(a1 * 10) / 10, Math.round(angleTo(mid, to) * 10) / 10];
}

/** Hip position + torso angle → shoulder point. */
export const shoulderOf = (hip: Pt, torso: number): Pt => step(hip, torso, LEN.torso);
