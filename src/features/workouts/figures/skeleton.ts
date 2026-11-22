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
  | { kind: 'barbell'; at?: 'hand' | 'shoulder' | 'hip' }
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
  | { type: 'line'; from: Pt; to: Pt; width: number; tone: 'body' | 'far' | 'gear' | 'cable' }
  | { type: 'circle'; at: Pt; r: number; tone: 'body' | 'gear' | 'hub'; fill: boolean };

export const STROKE = { body: 6, gear: 5, bar: 3, cable: 1.5 } as const;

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
    } else if (p.kind === 'barbell') {
      // On the back for squats: a little below and behind the shoulder, so the head stays visible.
      const at: Pt = p.at === 'shoulder' ? r1([s.shoulder[0] - 9, s.shoulder[1] + 4]) : p.at === 'hip' ? s.hip : s.hand;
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
  const body: Shape[] = s.segments.map((seg) => ({ type: 'line', from: seg.from, to: seg.to, width: STROKE.body, tone: seg.far ? 'far' : 'body' }));
  return [
    { type: 'line', from: [8, GROUND + 3], to: [VIEW_W - 8, GROUND + 3], width: 1.5, tone: 'cable' },
    ...gear,
    ...body,
    { type: 'circle', at: s.head, r: LEN.head, tone: 'body', fill: true },
    ...front,
  ];
}

/** Every point of a frame (for bounds checks). */
export function framePoints(frame: Frame): Pt[] {
  return frameShapes(frame).flatMap((sh) => (sh.type === 'line' ? [sh.from, sh.to] : [[sh.at[0] - sh.r, sh.at[1] - sh.r] as Pt, [sh.at[0] + sh.r, sh.at[1] + sh.r] as Pt]));
}
