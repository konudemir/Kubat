/** Figures: common gym machines and staples (extended library, part 3). */
import type { Frame } from '../skeleton';
import { bb, body, db, FLOOR, frames, line, seat, sh, stand, STAND_Y } from './kit';

const flatBench = { kind: 'bench' as const, from: [58, 112] as [number, number], to: [126, 112] as [number, number] };
const lying = { x: 118, y: 104, torso: -90, leg: [100, 180] as [number, number] };
const declined = { x: 112, y: 100, torso: -105, leg: [70, 150] as [number, number] };
const declineBench = { kind: 'bench' as const, from: [118, 104] as [number, number], to: [60, 118] as [number, number] };

const SEAT_HIP: [number, number] = [78, 100];
const machineSeat = seat(62, 94, 105, { at: 64, top: [57, 56] });
const seatedBody = (torso: number, hand: [number, number], elbow: 1 | -1 = 1) => body({ hip: SEAT_HIP, torso, hand, elbow, ankle: [110, FLOOR] });
const S = sh(SEAT_HIP, -8);
const S20 = sh(SEAT_HIP, -20);
// facing the pad (chest supported): torso leaning forward onto a pad
const padFront = [line([100, 96], [104, 60])];
const chestHip: [number, number] = [80, 100];
const plainSeat = seat(66, 96, 105);
const legPressSeat = [{ kind: 'bench' as const, from: [80, 111] as [number, number], to: [40, 88] as [number, number] }, { kind: 'platform' as const, angle: -45 }];
const seatedLP = (plateX: number) => [line([62, 106], [94, 106]), line([64, 106], [58, 58]), line([plateX, 80], [plateX, 128])];

export const GYM_FIGURES: Record<string, [Frame, Frame]> = {
  // ---- chest
  Incline_Chest_Press_Machine: frames(
    { pose: seatedBody(-20, [S20[0] + 16, S20[1] + 2]), props: [...machineSeat] },
    { pose: seatedBody(-20, [S20[0] + 32, S20[1] - 16]), props: [...machineSeat] },
  ),
  Decline_Bench_Press: frames(
    { pose: { ...declined, arm: [-15, -15] }, props: [declineBench, bb] },
    { pose: { ...declined, arm: [195, 5] }, props: [declineBench, bb] },
  ),
  Smith_Machine_Bench_Press: frames(
    { pose: { ...lying, arm: [0, 0] }, props: [flatBench, bb, line([150, 20], [150, 139])] },
    { pose: { ...lying, arm: [212, 25] }, props: [flatBench, bb, line([150, 20], [150, 139])] },
  ),
  Dumbbell_Pullover: frames(
    { pose: { ...lying, arm: [5, 5] }, props: [flatBench, db] },
    { pose: { ...lying, arm: [-70, -70] }, props: [flatBench, db] },
  ),

  // ---- back
  'Iso-Lateral_Row': frames(
    { pose: body({ hip: chestHip, torso: 20, arm: [95, 95], ankle: [104, FLOOR] }), props: [...plainSeat, ...padFront] },
    { pose: body({ hip: chestHip, torso: 20, arm: [200, 80], ankle: [104, FLOOR] }), props: [...plainSeat, ...padFront] },
  ),
  'Assisted_Pull-Up': frames(
    { pose: { x: 100, y: 86, torso: 0, arm: [0, 0], leg: [175, 230] }, props: [{ kind: 'bar', y: 14, x: 100 }, line([84, 126], [118, 126])] },
    { pose: { x: 100, y: 56, torso: 0, arm: [125, -10], leg: [175, 230] }, props: [{ kind: 'bar', y: 14, x: 100 }, line([84, 96], [118, 96])] },
  ),

  // ---- shoulders
  Reverse_Fly_Machine: frames(
    { pose: body({ hip: chestHip, torso: 15, arm: [88, 88], ankle: [104, FLOOR] }), props: [...plainSeat, ...padFront] },
    { pose: body({ hip: chestHip, torso: 15, arm: [-88, -88], ankle: [104, FLOOR] }), props: [...plainSeat, ...padFront] },
  ),
  Machine_Lateral_Raise: frames(
    { pose: { ...seatedBody(-8, [S[0] + 4, S[1] + 30]), arm: [178, 100] }, props: [...machineSeat] },
    { pose: { ...seatedBody(-8, [S[0] + 4, S[1] + 30]), arm: [95, 100] }, props: [...machineSeat] },
  ),
  Upright_Row: frames(
    { pose: stand(100, { arm: [178, 178] }), props: [bb] },
    { pose: body({ hip: [100, STAND_Y], torso: 0, hand: [106, STAND_Y - 26], elbow: 1, ankle: [100, FLOOR] }), props: [bb] },
  ),
  Dumbbell_Shrug: frames(
    { pose: stand(100, { arm: [180, 180] }), props: [db] },
    { pose: stand(100, { y: STAND_Y - 3, arm: [180, 180], foot: 120 }), props: [db] },
  ),

  // ---- arms
  Machine_Triceps_Extension: frames(
    { pose: { ...seatedBody(-8, [0, 0]), arm: [95, 0] }, props: [...machineSeat, line([92, 72], [112, 72])] },
    { pose: { ...seatedBody(-8, [0, 0]), arm: [95, 95] }, props: [...machineSeat, line([92, 72], [112, 72])] },
  ),
  Machine_Bicep_Curl: frames(
    { pose: { ...seatedBody(-8, [0, 0]), arm: [120, 125] }, props: [...machineSeat, line([88, 74], [110, 90])] },
    { pose: { ...seatedBody(-8, [0, 0]), arm: [120, 10] }, props: [...machineSeat, line([88, 74], [110, 90])] },
  ),
  EZ_Bar_Curl: frames(
    { pose: stand(100, { arm: [180, 180] }), props: [bb] },
    { pose: stand(100, { arm: [175, 25] }), props: [bb] },
  ),
  Concentration_Curl: frames(
    { pose: { x: 84, y: 100, torso: 35, arm: [160, 170], leg: [90, 180] }, props: [...plainSeat, db] },
    { pose: { x: 84, y: 100, torso: 35, arm: [160, 30], leg: [90, 180] }, props: [...plainSeat, db] },
  ),

  // ---- legs
  Seated_Leg_Press: frames(
    { pose: { x: 76, y: 100, torso: -10, arm: [160, 120], leg: [40, 150] }, props: seatedLP(122) },
    { pose: { x: 76, y: 100, torso: -10, arm: [160, 120], leg: [85, 85] }, props: seatedLP(136) },
  ),
  Smith_Machine_Squat: frames(
    { pose: stand(100, { arm: [-130, 20] }), props: [{ kind: 'barbell', at: 'shoulder' }, line([150, 20], [150, 139])] },
    { pose: body({ hip: [84, 108], torso: 20, arm: [-110, 40], ankle: [104, FLOOR] }), props: [{ kind: 'barbell', at: 'shoulder' }, line([150, 20], [150, 139])] },
  ),
  Calf_Press_Leg_Press: frames(
    { pose: { x: 72, y: 104, torso: -62, arm: [150, 90], leg: [55, 55], foot: 40 }, props: legPressSeat },
    { pose: { x: 72, y: 104, torso: -62, arm: [150, 90], leg: [55, 55], foot: 95 }, props: legPressSeat },
  ),
  Hip_Abduction_Machine: frames(
    { pose: { x: 84, y: 100, torso: -8, arm: [160, 120], leg: [90, 180], farLeg: [90, 180] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'knee', angle: 90 }] },
    { pose: { x: 84, y: 100, torso: -8, arm: [160, 120], leg: [82, 172], farLeg: [98, 188] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'knee', angle: 90 }] },
  ),
  Hip_Adduction_Machine: frames(
    { pose: { x: 84, y: 100, torso: -8, arm: [160, 120], leg: [82, 172], farLeg: [98, 188] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'knee', angle: 90 }] },
    { pose: { x: 84, y: 100, torso: -8, arm: [160, 120], leg: [90, 180], farLeg: [90, 180] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'knee', angle: 90 }] },
  ),
  Cable_Glute_Kickback: frames(
    { pose: body({ hip: [100, STAND_Y + 1], torso: 25, hand: [150, 76], ankle: [100, FLOOR], farLeg: [170, 170] }), props: [line([150, 40], [150, 139])] },
    { pose: body({ hip: [100, STAND_Y + 1], torso: 25, hand: [150, 76], ankle: [100, FLOOR], farLeg: [-140, -150] }), props: [line([150, 40], [150, 139])] },
  ),
  Trap_Bar_Deadlift: frames(
    { pose: body({ hip: [86, 108], torso: 45, hand: [100, 128], ankle: [100, FLOOR] }), props: [bb] },
    { pose: stand(100, { torso: -2 }), props: [bb] },
  ),

  // ---- core
  Ab_Crunch_Machine: frames(
    { pose: { ...seatedBody(-8, [0, 0]), arm: [-30, -150] }, props: [...machineSeat] },
    { pose: { ...seatedBody(40, [0, 0]), arm: [10, -130] }, props: [...machineSeat] },
  ),
};
