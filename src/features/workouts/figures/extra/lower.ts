/** Figures: legs and core (extended library). */
import type { Frame } from '../skeleton';
import { body, box, cable, db, FLOOR, frames, kb, line, onTorso, seat, sh, stand, STAND_Y } from './kit';

const FLOOR_Y = FLOOR;

export const LOWER_FIGURES: Record<string, [Frame, Frame]> = {
  // ---- legs
  Front_Squat: frames(
    { pose: stand(100, { arm: [80, -95] }), props: [{ kind: 'barbell', at: 'chest' }] },
    { pose: body({ hip: [84, 112], torso: 18, arm: [98, -77], ankle: [100, FLOOR_Y] }), props: [{ kind: 'barbell', at: 'chest' }] },
  ),
  Goblet_Squat: frames(
    { pose: body({ hip: [100, STAND_Y], torso: 0, hand: [108, 66], ankle: [100, FLOOR_Y] }), props: [kb] },
    { pose: body({ hip: [86, 114], torso: 15, hand: [onTorso([86, 114], 15, 0.65, 9)[0], onTorso([86, 114], 15, 0.65, 9)[1]], ankle: [100, FLOOR_Y] }), props: [kb] },
  ),
  Bulgarian_Split_Squat: frames(
    { pose: body({ hip: [100, 84], torso: 4, ankle: [116, FLOOR_Y], farAnkle: [60, 104], farKnee: -1, farFoot: -100 }), props: [box([40, 106], [70, 139]), db] },
    { pose: body({ hip: [96, 104], torso: 10, ankle: [116, FLOOR_Y], farAnkle: [60, 104], farKnee: -1, farFoot: -100 }), props: [box([40, 106], [70, 139]), db] },
  ),
  Hack_Squat: frames(
    { pose: body({ hip: [92, 82], torso: -14, arm: [-40, 40], ankle: [114, FLOOR_Y] }), props: [line([76, 130], [72, 34]), line([108, 139], [132, 128])] },
    { pose: body({ hip: [80, 110], torso: -14, arm: [-40, 40], ankle: [114, FLOOR_Y] }), props: [line([76, 130], [72, 34]), line([108, 139], [132, 128])] },
  ),
  Reverse_Lunge: frames(
    { pose: stand(100), props: [db] },
    { pose: body({ hip: [100, 106], torso: 4, ankle: [112, FLOOR_Y], farAnkle: [56, 134], farKnee: 1, farFoot: 180 }), props: [db] },
  ),
  'Step-Up': frames(
    { pose: body({ hip: [102, 86], torso: 6, ankle: [122, 108.5], farAnkle: [96, FLOOR_Y] }), props: [box([106, 110], [146, 139]), db] },
    { pose: body({ hip: [122, 56.5], torso: 2, ankle: [122, 108.5], farAnkle: [112, 96], farKnee: 1 }), props: [box([106, 110], [146, 139]), db] },
  ),
  Seated_Leg_Curl: frames(
    { pose: { x: 82, y: 100, torso: -10, arm: [150, 120], leg: [88, 92] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'ankle', angle: 0 }] },
    { pose: { x: 82, y: 100, torso: -10, arm: [150, 120], leg: [88, 175] }, props: [...seat(66, 98, 105, { at: 68, top: [62, 58] }), { kind: 'pad', at: 'ankle', angle: 90 }] },
  ),
  Glute_Bridge: frames(
    { pose: body({ hip: [96, 132], torso: -90, arm: [95, 92], ankle: [124, FLOOR_Y] }) },
    { pose: body({ hip: [100, 113], torso: -112, arm: [100, 95], ankle: [124, FLOOR_Y] }) },
  ),
  Seated_Calf_Raise: frames(
    { pose: { x: 84, y: 112, torso: 5, arm: [160, 120], leg: [90, 180], foot: 105 }, props: [...seat(66, 96, 117), { kind: 'pad', at: 'knee', angle: 90 }, line([104, 141], [122, 141])] },
    { pose: { x: 84, y: 108, torso: 5, arm: [160, 120], leg: [90, 180], foot: 62 }, props: [...seat(66, 96, 117), { kind: 'pad', at: 'knee', angle: 90 }, line([104, 141], [122, 141])] },
  ),
  Kettlebell_Swing: frames(
    { pose: body({ hip: [86, 94], torso: 62, hand: [96, 118], ankle: [100, FLOOR_Y] }), props: [kb] },
    { pose: stand(100, { torso: -3, arm: [88, 88] }), props: [kb] },
  ),
  Bodyweight_Squat: frames(
    { pose: stand(100, { arm: [88, 88] }) },
    { pose: body({ hip: [80, 112], torso: 35, arm: [78, 78], ankle: [100, FLOOR_Y] }) },
  ),
  'Single-Leg_Romanian_Deadlift': frames(
    { pose: stand(100), props: [db] },
    { pose: body({ hip: [96, STAND_Y + 2], torso: 84, arm: [180, 180], ankle: [100, FLOOR_Y], farLeg: [-96, -96], farFoot: 180 }), props: [db] },
  ),
  Wall_Sit: frames(
    { pose: { x: 76, y: FLOOR_Y - 26, torso: 0, arm: [178, 178], leg: [90, 180] }, props: [line([69, 30], [69, 139])] },
    { pose: { x: 76, y: FLOOR_Y - 26, torso: 0, arm: [175, 175], leg: [90, 180] }, props: [line([69, 30], [69, 139])] },
  ),

  // ---- core
  Crunch: frames(
    { pose: body({ hip: [100, 132], torso: -90, arm: [95, 95], ankle: [128, FLOOR_Y] }) },
    { pose: body({ hip: [100, 132], torso: -58, arm: [75, 75], ankle: [128, FLOOR_Y] }) },
  ),
  Cable_Crunch: frames(
    { pose: { x: 96, y: FLOOR_Y - 26, torso: 12, arm: [140, -20], leg: [180, -90], foot: -90 }, props: [cable([150, 8])] },
    { pose: { x: 96, y: FLOOR_Y - 26, torso: 78, arm: [210, 50], leg: [180, -90], foot: -90 }, props: [cable([150, 8])] },
  ),
  Side_Plank: frames(
    { pose: { x: 84, y: 112, torso: 72, arm: [178, 92], farArm: [2, 2], leg: [-108, -108], foot: 180 } },
    { pose: { x: 84, y: 112, torso: 72, arm: [178, 92], farArm: [0, 0], leg: [-108, -108], foot: 180 } },
  ),
  Russian_Twist: frames(
    { pose: body({ hip: [96, 132], torso: -38, hand: [114, 112], leg: [62, 112], foot: 60 }), props: [db] },
    { pose: body({ hip: [96, 132], torso: -38, hand: [102, 122], leg: [62, 112], foot: 60 }), props: [db] },
  ),
  Ab_Wheel_Rollout: frames(
    { pose: body({ hip: [86, FLOOR_Y - 26], torso: 60, hand: [118, 132], leg: [180, -90], foot: -90 }), props: [{ kind: 'wheel', at: [118, 133], r: 6 }] },
    { pose: body({ hip: [107, 124], torso: 86, hand: [176, 132], leg: [-125, -90], foot: -90 }), props: [{ kind: 'wheel', at: [176, 133], r: 6 }] },
  ),
  Dead_Bug: frames(
    { pose: { x: 104, y: 132, torso: -90, arm: [0, 0], farArm: [0, 0], leg: [0, 90], farLeg: [0, 90] } },
    { pose: { x: 104, y: 132, torso: -90, arm: [-80, -80], farArm: [0, 0], leg: [86, 88], farLeg: [0, 90] } },
  ),
  Mountain_Climbers: frames(
    { pose: body({ hip: [85, 112], torso: 70, hand: [117, FLOOR_Y], ankle: [98, 128], knee: 1, farLeg: [-110, -110], farFoot: 180 }) },
    { pose: body({ hip: [85, 112], torso: 70, hand: [117, FLOOR_Y], leg: [-110, -110], foot: 180, farAnkle: [98, 128], farKnee: 1 }) },
  ),
  Hollow_Hold: frames(
    { pose: { x: 100, y: 134, torso: -76, arm: [-82, -82], leg: [79, 79] } },
    { pose: { x: 100, y: 134, torso: -74, arm: [-80, -80], leg: [78, 78] } },
  ),
  Lying_Leg_Raise: frames(
    { pose: { x: 104, y: 134, torso: -90, arm: [95, 95], leg: [86, 86] } },
    { pose: { x: 104, y: 134, torso: -90, arm: [95, 95], leg: [2, 2] } },
  ),
  Pallof_Press: frames(
    { pose: body({ hip: [100, STAND_Y + 1], torso: 0, hand: [sh([100, STAND_Y + 1], 0)[0] + 10, sh([100, STAND_Y + 1], 0)[1] + 14], elbow: 1, ankle: [100, FLOOR_Y] }), props: [cable([186, 66])] },
    { pose: stand(100, { arm: [90, 90] }), props: [cable([186, 66])] },
  ),
  Dead_Hang: frames(
    { pose: { x: 100, y: 86, torso: 0, arm: [0, 0], leg: [180, 180] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
    { pose: { x: 100, y: 86, torso: 0, arm: [0, 0], leg: [178, 178] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
  ),
  Burpee: frames(
    { pose: stand(100, { arm: [2, 2] }) },
    { pose: body({ hip: [85, 112], torso: 70, hand: [117, FLOOR_Y], leg: [-110, -110], foot: 180 }) },
  ),
};

// keep imports referenced (db used above); line/onTorso/seat/sh used in several figures
void db;
void line;
void onTorso;
void seat;
void sh;
