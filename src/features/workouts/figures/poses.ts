/**
 * Start/end poses for every bundled exercise (see skeleton.ts for the angle
 * convention). Own work, drawn in code: no third-party images.
 * A test renders every frame and checks it stays inside the picture.
 */
import type { Frame, Pose, Prop } from './skeleton';
import { CARDIO_FIGURES } from './extra/cardio';
import { GYM_FIGURES } from './extra/gym';
import { LOWER_FIGURES } from './extra/lower';
import { UPPER_FIGURES } from './extra/upper';

const stand = (p: Partial<Pose> = {}): Pose => ({ x: 100, torso: 0, arm: [180, 180], leg: [180, 180], ...p });
const bb: Prop = { kind: 'barbell' };
const db: Prop = { kind: 'dumbbell' };

/** [start, end] per exercise id (core set). */
const CORE_FIGURES: Record<string, [Frame, Frame]> = {
  'Barbell_Bench_Press_-_Medium_Grip': [
    { pose: { x: 118, y: 104, torso: -90, arm: [0, 0], leg: [100, 180] }, props: [{ kind: 'bench', from: [58, 112], to: [126, 112] }, bb] },
    { pose: { x: 118, y: 104, torso: -90, arm: [212, 25], leg: [100, 180] }, props: [{ kind: 'bench', from: [58, 112], to: [126, 112] }, bb] },
  ],
  Incline_Dumbbell_Press: [
    { pose: { x: 118, y: 108, torso: -55, arm: [5, 5], leg: [95, 180] }, props: [{ kind: 'bench', from: [126, 115], to: [84, 90] }, db] },
    { pose: { x: 118, y: 108, torso: -55, arm: [205, 15], leg: [95, 180] }, props: [{ kind: 'bench', from: [126, 115], to: [84, 90] }, db] },
  ],
  Dumbbell_Bench_Press: [
    { pose: { x: 118, y: 104, torso: -90, arm: [0, 0], leg: [100, 180] }, props: [{ kind: 'bench', from: [58, 112], to: [126, 112] }, db] },
    { pose: { x: 118, y: 104, torso: -90, arm: [215, 20], leg: [100, 180] }, props: [{ kind: 'bench', from: [58, 112], to: [126, 112] }, db] },
  ],
  Barbell_Squat: [
    { pose: stand({ arm: [-130, 20] }), props: [{ kind: 'barbell', at: 'shoulder' }] },
    { pose: { x: 81, torso: 40, arm: [-90, 60], leg: [95, 195] }, props: [{ kind: 'barbell', at: 'shoulder' }] },
  ],
  Barbell_Deadlift: [
    { pose: { x: 80, torso: 62, arm: [180, 180], leg: [115, 170] }, props: [bb] },
    { pose: stand({ x: 104, torso: -3 }), props: [bb] },
  ],
  Romanian_Deadlift: [
    { pose: stand({ arm: [178, 180] }), props: [bb] },
    { pose: { x: 95, torso: 75, arm: [180, 180], leg: [168, 180] }, props: [bb] },
  ],
  Standing_Military_Press: [
    { pose: stand({ arm: [150, 0] }), props: [bb] },
    { pose: stand({ arm: [3, 0] }), props: [bb] },
  ],
  Dumbbell_Shoulder_Press: [
    { pose: stand({ arm: [160, 10] }), props: [db] },
    { pose: stand({ arm: [5, 0] }), props: [db] },
  ],
  Bent_Over_Barbell_Row: [
    { pose: { x: 92, torso: 70, arm: [180, 180], leg: [160, 195] }, props: [bb] },
    { pose: { x: 92, torso: 70, arm: [-100, 180], leg: [160, 195] }, props: [bb] },
  ],
  'One-Arm_Dumbbell_Row': [
    { pose: { x: 82, torso: 80, arm: [180, 180], farArm: [178, 180], leg: [175, 180] }, props: [{ kind: 'bench', from: [104, 120], to: [150, 120] }, db] },
    { pose: { x: 82, torso: 80, arm: [-95, 180], farArm: [178, 180], leg: [175, 180] }, props: [{ kind: 'bench', from: [104, 120], to: [150, 120] }, db] },
  ],
  Seated_Cable_Rows: [
    { pose: { x: 80, y: 120, torso: 15, arm: [90, 90], leg: [82, 95], foot: 0 }, props: [{ kind: 'cable', to: [190, 108] }, { kind: 'bench', from: [64, 126], to: [96, 126] }] },
    { pose: { x: 80, y: 120, torso: -5, arm: [205, 85], leg: [82, 95], foot: 0 }, props: [{ kind: 'cable', to: [190, 108] }, { kind: 'bench', from: [64, 126], to: [96, 126] }] },
  ],
  Pullups: [
    { pose: { x: 100, y: 86, torso: 0, arm: [0, 0], leg: [175, 230] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
    { pose: { x: 100, y: 56, torso: 0, arm: [125, -10], leg: [175, 230] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
  ],
  'Chin-Up': [
    { pose: { x: 100, y: 86, torso: -4, arm: [0, 0], leg: [175, 225] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
    { pose: { x: 100, y: 56, torso: -8, arm: [130, -5], leg: [170, 225] }, props: [{ kind: 'bar', y: 14, x: 100 }] },
  ],
  'Wide-Grip_Lat_Pulldown': [
    { pose: { x: 95, y: 100, torso: -8, arm: [2, 0], leg: [90, 180] }, props: [{ kind: 'cable', to: [92, 6] }, { kind: 'bench', from: [78, 107], to: [112, 107] }] },
    { pose: { x: 95, y: 100, torso: -8, arm: [200, 5], leg: [90, 180] }, props: [{ kind: 'cable', to: [92, 6] }, { kind: 'bench', from: [78, 107], to: [112, 107] }] },
  ],
  Barbell_Curl: [
    { pose: stand({ arm: [180, 180] }), props: [bb] },
    { pose: stand({ arm: [175, 25] }), props: [bb] },
  ],
  Hammer_Curls: [
    { pose: stand({ arm: [180, 180] }), props: [db] },
    { pose: stand({ arm: [175, 25] }), props: [db] },
  ],
  Triceps_Pushdown: [
    { pose: stand({ torso: 10, arm: [175, 40] }), props: [{ kind: 'cable', to: [150, 8] }] },
    { pose: stand({ torso: 10, arm: [178, 178] }), props: [{ kind: 'cable', to: [150, 8] }] },
  ],
  'Dips_-_Triceps_Version': [
    { pose: { x: 100, y: 78, torso: 0, arm: [180, 180], leg: [180, 240] }, props: [{ kind: 'bar', y: 84, x: 100 }] },
    { pose: { x: 93, y: 98, torso: 10, arm: [-140, 95], leg: [180, 240] }, props: [{ kind: 'bar', y: 84, x: 100 }] },
  ],
  Leg_Press: [
    { pose: { x: 72, y: 104, torso: -62, arm: [150, 90], leg: [25, 135] }, props: [{ kind: 'bench', from: [80, 111], to: [40, 88] }, { kind: 'platform', angle: -45 }] },
    { pose: { x: 72, y: 104, torso: -62, arm: [150, 90], leg: [52, 52] }, props: [{ kind: 'bench', from: [80, 111], to: [40, 88] }, { kind: 'platform', angle: -45 }] },
  ],
  Leg_Extensions: [
    { pose: { x: 90, y: 100, torso: -5, arm: [170, 170], leg: [90, 180] }, props: [{ kind: 'bench', from: [70, 107], to: [118, 107] }, { kind: 'pad', at: 'ankle', angle: 90 }] },
    { pose: { x: 90, y: 100, torso: -5, arm: [170, 170], leg: [90, 95] }, props: [{ kind: 'bench', from: [70, 107], to: [118, 107] }, { kind: 'pad', at: 'ankle', angle: 5 }] },
  ],
  Lying_Leg_Curls: [
    { pose: { x: 100, y: 104, torso: -90, arm: [200, 160], leg: [90, 90], foot: 180 }, props: [{ kind: 'bench', from: [52, 111], to: [135, 111] }] },
    { pose: { x: 100, y: 104, torso: -90, arm: [200, 160], leg: [90, 15], foot: 100 }, props: [{ kind: 'bench', from: [52, 111], to: [135, 111] }] },
  ],
  Dumbbell_Lunges: [
    { pose: stand(), props: [db] },
    { pose: { x: 100, torso: 0, arm: [180, 180], leg: [100, 180], farLeg: [200, 260], farFoot: 180 }, props: [db] },
  ],
  Standing_Calf_Raises: [
    { pose: stand({ arm: [180, 180] }), props: [db] },
    { pose: stand({ arm: [180, 180], foot: 145 }), props: [db] },
  ],
  Side_Lateral_Raise: [
    { pose: stand({ arm: [175, 175] }), props: [db] },
    { pose: stand({ arm: [95, 95] }), props: [db] },
  ],
  Face_Pull: [
    { pose: stand({ torso: -5, arm: [80, 80] }), props: [{ kind: 'cable', to: [186, 40] }] },
    { pose: stand({ torso: -5, arm: [-95, 60] }), props: [{ kind: 'cable', to: [186, 40] }] },
  ],
  Barbell_Hip_Thrust: [
    { pose: { x: 92, y: 124, torso: -58, arm: [120, 150], leg: [62, 172] }, props: [{ kind: 'bench', from: [34, 113], to: [66, 113] }, { kind: 'barbell', at: 'hip' }] },
    { pose: { x: 97, y: 110, torso: -84, arm: [120, 150], leg: [88, 178] }, props: [{ kind: 'bench', from: [34, 113], to: [66, 113] }, { kind: 'barbell', at: 'hip' }] },
  ],
  Plank: [
    { pose: { x: 90, torso: 80, arm: [180, 90], leg: [-100, -100], foot: 180 } },
    { pose: { x: 90, torso: 82, arm: [180, 90], leg: [-98, -98], foot: 180 } },
  ],
  Hanging_Leg_Raise: [
    { pose: { x: 100, y: 80, torso: 0, arm: [0, 0], leg: [180, 180] }, props: [{ kind: 'bar', y: 8, x: 100 }] },
    { pose: { x: 100, y: 80, torso: -5, arm: [0, 0], leg: [90, 90] }, props: [{ kind: 'bar', y: 8, x: 100 }] },
  ],
  Cable_Crossover: [
    { pose: stand({ torso: 15, arm: [-40, -20] }), props: [{ kind: 'cable', to: [24, 16] }] },
    { pose: stand({ torso: 15, arm: [150, 150] }), props: [{ kind: 'cable', to: [24, 16] }] },
  ],
};

/** Every bundled exercise's figure: core set + the extended library (extra/*.ts). */
export const EXERCISE_FIGURES: Record<string, [Frame, Frame]> = { ...CORE_FIGURES, ...UPPER_FIGURES, ...LOWER_FIGURES, ...CARDIO_FIGURES, ...GYM_FIGURES };
