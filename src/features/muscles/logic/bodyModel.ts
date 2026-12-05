/**
 * The 3D body, as data (pure). Every body part is a tapered elliptical tube:
 * horizontal cross-sections (knots) at heights y (0 = top of the head, 177 = soles,
 * roughly cm for a 177 cm person) with half-width `a` (left–right), half-depth `b`
 * (front–back) and a centre offset (cx to the person's left, cz forward).
 * Muscles are outlines on a tube's surface, given as [θ, y] corners: θ = degrees
 * around the tube — 90 = front, 0 = the person's left side, −90 = back, 180 = right side. Left-side parts and patches are mirrored to the right.
 * Drawn by body3d.ts; no images, all Kubat's own geometry.
 */
import type { BodyMuscle } from './regions';

export type Knot = { y: number; a: number; b: number; cx?: number; cz?: number };
/** [θ in degrees, y] — a corner of a muscle outline drawn on the tube's surface. */
export type PatchPoint = [number, number];
export type Part = {
  id: string;
  knots: Knot[];
  /** Drawn on top of parts with a lower bias when depths are close. */
  bias: number;
  /** Left-side part: mirrored to a right one. */
  mirror?: boolean;
  patches: { muscle: BodyMuscle; shape: PatchPoint[]; mirror?: boolean }[];
};

export const BODY_TOP = -1;
export const BODY_BOTTOM = 177;

export const BODY_PARTS: Part[] = [
  {
    id: 'thigh',
    bias: -3,
    mirror: true,
    knots: [
      { y: 88, a: 8.2, b: 9, cx: 8.6 },
      { y: 96, a: 8, b: 8.6, cx: 9 },
      { y: 110, a: 6.6, b: 7.2, cx: 9.4 },
      { y: 124, a: 5.2, b: 5.6, cx: 9.6 },
      { y: 131, a: 4.6, b: 4.8, cx: 9.6 },
    ],
    patches: [
      { muscle: 'quads', shape: [[20, 92], [80, 91], [132, 94], [150, 106], [155, 118], [140, 128], [95, 130], [55, 129], [25, 122], [8, 108], [10, 98]] },
      { muscle: 'adductors', shape: [[138, 90], [180, 89], [212, 90], [205, 102], [190, 112], [168, 114], [152, 104]] },
      { muscle: 'hamstrings', shape: [[216, 94], [270, 93], [336, 95], [338, 108], [328, 122], [305, 129], [270, 130], [232, 128], [214, 118], [210, 104]] },
    ],
  },
  {
    id: 'shin',
    bias: -3,
    mirror: true,
    knots: [
      { y: 131, a: 4.6, b: 4.8, cx: 9.6 },
      { y: 138, a: 4.8, b: 5.6, cx: 9.6, cz: -0.8 },
      { y: 146, a: 4.3, b: 5, cx: 9.6, cz: -0.6 },
      { y: 160, a: 3, b: 3.3, cx: 9.6 },
      { y: 171, a: 2.6, b: 2.8, cx: 9.6 },
    ],
    patches: [{ muscle: 'calves', shape: [[200, 133], [270, 132], [340, 133], [342, 142], [330, 152], [305, 160], [270, 162], [240, 160], [210, 152], [198, 142]] }],
  },
  {
    id: 'foot',
    bias: -2,
    mirror: true,
    knots: [
      { y: 170, a: 2.8, b: 3.2, cx: 9.8, cz: 0.5 },
      { y: 175, a: 3.2, b: 6, cx: 10, cz: 3 },
      { y: 177, a: 3, b: 6, cx: 10, cz: 3 },
    ],
    patches: [],
  },
  {
    id: 'torso',
    bias: 0,
    knots: [
      { y: 27, a: 7.5, b: 6, cz: -1 },
      { y: 31, a: 15, b: 8.5, cz: -1.5 },
      { y: 35, a: 17, b: 10.5, cz: -0.5 },
      { y: 42, a: 16.5, b: 11.5, cz: 0.5 },
      { y: 50, a: 15, b: 10.5 },
      { y: 60, a: 13.2, b: 9.5 },
      { y: 68, a: 13.5, b: 9.5 },
      { y: 76, a: 15.5, b: 10.5, cz: -0.5 },
      { y: 84, a: 16.5, b: 11, cz: -1 },
      { y: 91, a: 15.5, b: 9.8, cz: -0.5 },
      { y: 96, a: 8, b: 6 },
    ],
    patches: [
      { muscle: 'midBack', mirror: true, shape: [[-88.5, 36], [-60, 37], [-44, 40], [-50, 47], [-66, 53], [-80, 57], [-88.5, 57]] },
      { muscle: 'traps', mirror: true, shape: [[-88.5, 27.5], [-60, 27.5], [-40, 29.5], [-18, 31.5], [-30, 34], [-55, 38], [-70, 44], [-84, 52], [-88.5, 53]] },
      { muscle: 'traps', mirror: true, shape: [[72, 27.5], [45, 27.5], [14, 30.8], [30, 31.5], [60, 30]] },
      { muscle: 'upperChest', mirror: true, shape: [[88.5, 34], [60, 33], [35, 34], [22, 37], [24, 40], [50, 40.5], [88.5, 40]] },
      { muscle: 'chest', mirror: true, shape: [[88.5, 40.6], [50, 41.1], [24, 40.6], [18, 43], [22, 47], [40, 50.5], [60, 51.5], [88.5, 50]] },
      { muscle: 'obliques', mirror: true, shape: [[72, 53], [52, 52], [30, 54], [24, 60], [28, 68], [40, 76], [62, 80], [74, 76], [73, 64]] },
      { muscle: 'abs', mirror: true, shape: [[88.5, 53], [76, 53], [75, 60], [75, 68], [77, 76], [80, 82], [88.5, 84]] },
      { muscle: 'lats', mirror: true, shape: [[-42, 38], [-20, 38], [-6, 42], [-4, 50], [-12, 58], [-30, 64], [-55, 69], [-80, 72], [-84, 66], [-66, 58], [-52, 48]] },
      { muscle: 'lowerBack', mirror: true, shape: [[-88.5, 57.5], [-78, 57.5], [-70, 63], [-66, 72], [-70, 77], [-88.5, 77]] },
      { muscle: 'abductors', mirror: true, shape: [[-30, 73], [0, 72], [22, 73], [18, 79], [10, 85], [-8, 86], [-24, 80]] },
      { muscle: 'glutes', mirror: true, shape: [[-88.5, 77.5], [-60, 76.5], [-30, 78], [-16, 84], [-18, 90], [-34, 95], [-60, 96], [-88.5, 95]] },
    ],
  },
  {
    id: 'neck',
    bias: 5,
    knots: [
      { y: 20, a: 5, b: 5.5, cz: -0.5 },
      { y: 30, a: 6.2, b: 6, cz: -1 },
    ],
    patches: [
      { muscle: 'neck', shape: [[40, 22], [140, 22], [155, 29.5], [25, 29.5]] },
      { muscle: 'traps', shape: [[-40, 22], [-140, 22], [-158, 29.5], [-22, 29.5]] },
    ],
  },
  {
    id: 'head',
    bias: 10,
    knots: [
      { y: -1, a: 0.6, b: 0.6 },
      { y: 1, a: 5, b: 5.8 },
      { y: 6, a: 7.6, b: 8.8 },
      { y: 12, a: 7.8, b: 9 },
      { y: 17, a: 6.8, b: 8, cz: 0.5 },
      { y: 21, a: 4.5, b: 5.5, cz: 1 },
      { y: 23, a: 2, b: 2.5, cz: 1.5 },
    ],
    patches: [],
  },
  {
    id: 'upperArm',
    bias: 8,
    mirror: true,
    knots: [
      { y: 29, a: 3.5, b: 4, cx: 18 },
      { y: 32, a: 6, b: 6.5, cx: 19.5 },
      { y: 38, a: 5.6, b: 6, cx: 20.5 },
      { y: 46, a: 4.6, b: 5, cx: 21.3 },
      { y: 57, a: 3.8, b: 4, cx: 22.3 },
    ],
    patches: [
      { muscle: 'sideDelts', shape: [[-20, 29.5], [60, 29.5], [56, 36], [38, 43], [20, 44], [0, 40], [-22, 35]] },
      { muscle: 'frontDelts', shape: [[62, 29.5], [135, 29.5], [125, 35], [100, 40], [80, 42.5], [58, 37]] },
      { muscle: 'rearDelts', shape: [[-22, 29.5], [-108, 29.5], [-104, 35], [-75, 41], [-45, 43], [-24, 37]] },
      { muscle: 'biceps', shape: [[80, 43.5], [120, 42.5], [150, 47], [148, 53], [125, 56.5], [90, 56.5], [60, 52], [62, 46]] },
      { muscle: 'triceps', shape: [[-30, 41], [-90, 39], [-160, 42], [-160, 52], [-130, 56.5], [-60, 56.5], [-22, 50], [-20, 44]] },
    ],
  },
  {
    id: 'forearm',
    bias: 8,
    mirror: true,
    knots: [
      { y: 57, a: 3.8, b: 4, cx: 22.3 },
      { y: 62, a: 4.3, b: 4.2, cx: 23 },
      { y: 72, a: 3.4, b: 3, cx: 24 },
      { y: 81, a: 2.6, b: 2, cx: 24.6 },
    ],
    patches: [
      { muscle: 'forearms', shape: [[70, 58], [150, 58], [215, 59], [205, 70], [190, 79], [100, 79], [80, 70]] },
      { muscle: 'forearms', shape: [[-95, 58], [-20, 58], [62, 58], [55, 70], [40, 79], [-60, 79], [-85, 68]] },
    ],
  },
  {
    id: 'hand',
    bias: 8,
    mirror: true,
    knots: [
      { y: 81, a: 2.6, b: 1.6, cx: 24.7 },
      { y: 86, a: 3, b: 1.4, cx: 25 },
      { y: 92, a: 1.4, b: 0.9, cx: 25.2 },
    ],
    patches: [],
  },
];
