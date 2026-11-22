/** Shared bits for the extended library's figures (see ../build.ts). */
import { body, FLOOR, STAND_Y } from '../build';
import { LEN, shoulderOf, step, type Frame, type Pose, type Prop, type Pt } from '../skeleton';

export { body, FLOOR, STAND_Y };
export const bb: Prop = { kind: 'barbell' };
export const db: Prop = { kind: 'dumbbell' };
export const kb: Prop = { kind: 'kettlebell' };
export const line = (from: Pt, to: Pt): Prop => ({ kind: 'line', from, to });
export const box = (from: Pt, to: Pt): Prop => ({ kind: 'box', from, to });
export const cable = (to: Pt): Prop => ({ kind: 'cable', to });
export const wheel = (at: Pt, r: number): Prop => ({ kind: 'wheel', at, r });

/** Standing (straight legs, feet flat) with the given hip x, torso and arms. */
export function stand(x = 100, p: Partial<Pose> = {}): Pose {
  return { x, y: STAND_Y, torso: 0, arm: [180, 180], leg: [180, 180], ...p };
}

/** Point along the torso: t = 0 at the hip, 1 at the shoulder, then pushed `out` to the front (right of the torso). */
export function onTorso(hip: Pt, torso: number, t: number, out = 0): Pt {
  const p = step(hip, torso, LEN.torso * t);
  return step(p, torso + 90, out);
}

export const sh = shoulderOf;

/** Seat (+ optional backrest) for machines and benches seen from the side. */
export function seat(x0: number, x1: number, y: number, back?: { at: number; top: Pt }): Prop[] {
  const out: Prop[] = [line([x0, y], [x1, y]), line([(x0 + x1) / 2, y], [(x0 + x1) / 2, 139])];
  if (back) out.push(line([back.at, y], back.top));
  return out;
}

export const frames = (a: Frame, b: Frame): [Frame, Frame] => [a, b];
