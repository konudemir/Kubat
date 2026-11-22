/** Figures: chest, back, shoulders, arms (extended library). */
import type { Frame } from '../skeleton';
import { bb, body, box, cable, db, FLOOR, frames, line, onTorso, seat, sh, stand, STAND_Y } from './kit';

const flatBench = { kind: 'bench' as const, from: [58, 112] as [number, number], to: [126, 112] as [number, number] };
const inclineBench = { kind: 'bench' as const, from: [126, 115] as [number, number], to: [84, 90] as [number, number] };
const lying = { x: 118, y: 104, torso: -90, leg: [100, 180] as [number, number] };
const inclined = { x: 118, y: 108, torso: -55, leg: [95, 180] as [number, number] };

// seated machine body: hip, torso leaning back a little against a pad
const SEAT_HIP: [number, number] = [78, 100];
const SEAT_T = -8;
const seated = (hand: [number, number], elbow: 1 | -1 = 1) => body({ hip: SEAT_HIP, torso: SEAT_T, hand, elbow, ankle: [110, FLOOR] });
const machineSeat = seat(62, 94, 105, { at: 64, top: [57, 56] });
const S = sh(SEAT_HIP, SEAT_T);

export const UPPER_FIGURES: Record<string, [Frame, Frame]> = {
  // ---- chest
  Pushups: frames(
    { pose: body({ hip: [85, 112], torso: 70, hand: [117, FLOOR], leg: [-110, -110], foot: 180 }) },
    { pose: body({ hip: [80, 121.5], torso: 80, hand: [114, FLOOR], leg: [-100, -100], foot: 180 }) },
  ),
  Barbell_Incline_Bench_Press: frames(
    { pose: { ...inclined, arm: [5, 5] }, props: [inclineBench, bb] },
    { pose: { ...inclined, arm: [205, 15] }, props: [inclineBench, bb] },
  ),
  Dumbbell_Flyes: frames(
    { pose: { ...lying, arm: [0, 0] }, props: [flatBench, db] },
    { pose: { ...lying, arm: [150, 165] }, props: [flatBench, db] },
  ),
  'Close-Grip_Bench_Press': frames(
    { pose: { ...lying, arm: [0, 0] }, props: [flatBench, bb] },
    { pose: { ...lying, arm: [200, 15] }, props: [flatBench, bb] },
  ),
  Machine_Chest_Press: frames(
    { pose: seated([S[0] + 18, S[1] + 4]), props: [...machineSeat] },
    { pose: seated([S[0] + 37, S[1] + 2]), props: [...machineSeat] },
  ),
  Pec_Deck_Fly: frames(
    { pose: { ...seated([0, 0]), arm: [-85, 0] }, props: [...machineSeat] },
    { pose: { ...seated([0, 0]), arm: [80, 0] }, props: [...machineSeat] },
  ),

  // ---- back
  Sumo_Deadlift: frames(
    { pose: body({ hip: [84, 108], torso: 60, hand: [113, 128], ankle: [100, FLOOR] }), props: [bb] },
    { pose: stand(100, { torso: -2 }), props: [bb] },
  ),
  'T-Bar_Row': frames(
    { pose: body({ hip: [84, 92], torso: 45, hand: [109, 106], ankle: [96, FLOOR] }), props: [bb, line([28, 139], [109, 106])] },
    { pose: body({ hip: [84, 92], torso: 45, hand: [101, 86], ankle: [96, FLOOR] }), props: [bb, line([28, 139], [101, 86])] },
  ),
  Chest_Supported_Row: frames(
    { pose: body({ hip: [86, 96], torso: 55, hand: [114, 114], ankle: [70, FLOOR], knee: -1 }), props: [line([96, 104], [124, 84]), line([110, 94], [110, 139]), db] },
    { pose: body({ hip: [86, 96], torso: 55, hand: [104, 92], ankle: [70, FLOOR], knee: -1 }), props: [line([96, 104], [124, 84]), line([110, 94], [110, 139]), db] },
  ),
  'Straight-Arm_Pulldown': frames(
    { pose: body({ hip: [96, STAND_Y + 1], torso: 15, arm: [62, 62], ankle: [100, FLOOR] }), props: [cable([186, 16])] },
    { pose: body({ hip: [96, STAND_Y + 1], torso: 15, arm: [168, 168], ankle: [100, FLOOR] }), props: [cable([186, 16])] },
  ),
  Inverted_Row: frames(
    { pose: { x: 76, y: 116, torso: 74, arm: [4, 4], leg: [-106, -106] }, props: [{ kind: 'bar', y: 70, x: 111 }] },
    { pose: body({ hip: [71, 104], torso: 60, hand: [111, 70], elbow: -1, leg: [-120, -120] }), props: [{ kind: 'bar', y: 70, x: 111 }] },
  ),
  Back_Extension: frames(
    { pose: body({ hip: [96, 84], torso: 150, hand: onTorso([96, 84], 150, 0.75, -4), leg: [-135, -135] }), props: [line([62, 128], [102, 88]), line([66, 128], [66, 139]), line([100, 90], [112, 139])] },
    { pose: body({ hip: [96, 84], torso: 45, hand: onTorso([96, 84], 45, 0.75, 4), leg: [-135, -135] }), props: [line([62, 128], [102, 88]), line([66, 128], [66, 139]), line([100, 90], [112, 139])] },
  ),
  Good_Morning: frames(
    { pose: stand(100, { arm: [-130, 20] }), props: [{ kind: 'barbell', at: 'shoulder' }] },
    { pose: body({ hip: [88, STAND_Y + 3], torso: 80, arm: [-50, 100], ankle: [98, FLOOR] }), props: [{ kind: 'barbell', at: 'shoulder' }] },
  ),
  'Close-Grip_Lat_Pulldown': frames(
    { pose: { x: 95, y: 100, torso: -15, arm: [0, 0], leg: [90, 180] }, props: [cable([90, 6]), { kind: 'bench', from: [78, 107], to: [112, 107] }] },
    { pose: { x: 95, y: 100, torso: -15, arm: [195, 10], leg: [90, 180] }, props: [cable([90, 6]), { kind: 'bench', from: [78, 107], to: [112, 107] }] },
  ),

  // ---- shoulders
  Arnold_Press: frames({ pose: stand(100, { arm: [150, -5] }), props: [db] }, { pose: stand(100, { arm: [3, 0] }), props: [db] }),
  Rear_Delt_Fly: frames(
    { pose: body({ hip: [92, STAND_Y + 4], torso: 78, arm: [180, 180], ankle: [100, FLOOR] }), props: [db] },
    { pose: body({ hip: [92, STAND_Y + 4], torso: 78, arm: [-75, -80], ankle: [100, FLOOR] }), props: [db] },
  ),
  Front_Raise: frames({ pose: stand(100, { arm: [176, 176] }), props: [db] }, { pose: stand(100, { arm: [88, 88] }), props: [db] }),
  Cable_Lateral_Raise: frames(
    { pose: stand(100, { arm: [172, 172] }), props: [cable([40, 134])] },
    { pose: stand(100, { arm: [92, 92] }), props: [cable([40, 134])] },
  ),
  Machine_Shoulder_Press: frames(
    { pose: body({ hip: SEAT_HIP, torso: -4, hand: [sh(SEAT_HIP, -4)[0] + 8, sh(SEAT_HIP, -4)[1] - 4], elbow: -1, ankle: [110, FLOOR] }), props: [...machineSeat] },
    { pose: body({ hip: SEAT_HIP, torso: -4, hand: [sh(SEAT_HIP, -4)[0] + 4, sh(SEAT_HIP, -4)[1] - 37], ankle: [110, FLOOR] }), props: [...machineSeat] },
  ),

  // ---- arms
  Dumbbell_Curl: frames({ pose: stand(100, { arm: [180, 180] }), props: [db] }, { pose: stand(100, { arm: [176, 28] }), props: [db] }),
  Incline_Dumbbell_Curl: frames(
    { pose: { ...inclined, arm: [182, 182] }, props: [inclineBench, db] },
    { pose: { ...inclined, arm: [182, 40] }, props: [inclineBench, db] },
  ),
  Preacher_Curl: frames(
    { pose: { x: 84, y: 100, torso: 15, arm: [135, 150], leg: [90, 180] }, props: [line([97, 77], [110, 90]), line([104, 84], [104, 139]), { kind: 'bench', from: [70, 106], to: [98, 106] }, bb] },
    { pose: { x: 84, y: 100, torso: 15, arm: [135, 20], leg: [90, 180] }, props: [line([97, 77], [110, 90]), line([104, 84], [104, 139]), { kind: 'bench', from: [70, 106], to: [98, 106] }, bb] },
  ),
  Cable_Curl: frames(
    { pose: stand(100, { arm: [180, 172] }), props: [cable([150, 136])] },
    { pose: stand(100, { arm: [176, 28] }), props: [cable([150, 136])] },
  ),
  Overhead_Triceps_Extension: frames(
    { pose: stand(100, { arm: [8, 195] }), props: [db] },
    { pose: stand(100, { arm: [5, 5] }), props: [db] },
  ),
  Skull_Crusher: frames(
    { pose: { ...lying, arm: [-12, -12] }, props: [flatBench, bb] },
    { pose: { ...lying, arm: [-15, -125] }, props: [flatBench, bb] },
  ),
  Cable_Overhead_Triceps_Extension: frames(
    { pose: body({ hip: [100, STAND_Y + 1], torso: 25, arm: [30, -150], ankle: [104, FLOOR] }), props: [cable([24, 60])] },
    { pose: body({ hip: [100, STAND_Y + 1], torso: 25, arm: [32, 32], ankle: [104, FLOOR] }), props: [cable([24, 60])] },
  ),
  Bench_Dip: frames(
    { pose: body({ hip: [86, 104], torso: 0, hand: [84, 108], ankle: [128, FLOOR] }), props: [box([50, 108], [84, 139])] },
    { pose: body({ hip: [86, 122], torso: 0, hand: [84, 108], ankle: [126, FLOOR] }), props: [box([50, 108], [84, 139])] },
  ),
};
