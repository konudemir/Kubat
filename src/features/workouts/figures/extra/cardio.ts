/** Figures: cardio (extended library). Strides alternate near/far leg. */
import type { Frame, Pose } from '../skeleton';
import { body, box, cable, FLOOR, frames, line, STAND_Y, wheel } from './kit';

/** One stride: near leg forward, far leg back (swap for the other frame). */
function stride(x: number, lean: number, reach: number, lift: number, swap = false): Pose {
  const hip: [number, number] = [x, STAND_Y + 3];
  const front: [number, number] = [x + reach, FLOOR - lift * 0.3];
  const back: [number, number] = [x - reach * 0.9, FLOOR - lift];
  const armF: [number, number] = [150, 70];
  const armB: [number, number] = [-150, 160];
  return body({
    hip,
    torso: lean,
    ankle: swap ? back : front,
    farAnkle: swap ? front : back,
    knee: swap ? 1 : -1,
    farKnee: swap ? -1 : 1,
    arm: swap ? armF : armB,
    farArm: swap ? armB : armF,
    foot: swap ? 150 : 95,
    farFoot: swap ? 95 : 150,
  });
}

const treadmill = [box([34, 136], [176, 141]), line([170, 136], [176, 74]), line([176, 74], [150, 80])];

export const CARDIO_FIGURES: Record<string, [Frame, Frame]> = {
  Treadmill_Run: frames({ pose: stride(96, 10, 26, 14), props: treadmill }, { pose: stride(96, 10, 26, 14, true), props: treadmill }),
  Running: frames({ pose: stride(100, 12, 28, 18) }, { pose: stride(100, 12, 28, 18, true) }),
  Walking: frames({ pose: stride(100, 2, 16, 2) }, { pose: stride(100, 2, 16, 2, true) }),
  Incline_Walk: frames({ pose: stride(96, 8, 16, 4), props: treadmill }, { pose: stride(96, 8, 16, 4, true), props: treadmill }),
  Elliptical: frames(
    { pose: { ...stride(96, 4, 14, 8), arm: [150, 60], farArm: [120, 80] }, props: [line([40, 139], [170, 139]), line([66, 139], [130, 126]), line([150, 139], [150, 50])] },
    { pose: { ...stride(96, 4, 14, 8, true), arm: [120, 80], farArm: [150, 60] }, props: [line([40, 139], [170, 139]), line([66, 139], [130, 126]), line([150, 139], [150, 50])] },
  ),
  Stationary_Bike: frames(
    { pose: body({ hip: [88, 84], torso: 32, hand: [128, 64], ankle: [120, 124], farAnkle: [100, 108], farKnee: -1 }), props: [line([78, 89], [98, 89]), line([88, 89], [110, 116]), line([110, 116], [128, 66]), wheel([110, 116], 12), line([96, 139], [140, 139])] },
    { pose: body({ hip: [88, 84], torso: 32, hand: [128, 64], ankle: [100, 108], farAnkle: [120, 124], farKnee: -1 }), props: [line([78, 89], [98, 89]), line([88, 89], [110, 116]), line([110, 116], [128, 66]), wheel([110, 116], 12), line([96, 139], [140, 139])] },
  ),
  Cycling: frames(
    { pose: body({ hip: [90, 80], torso: 52, hand: [134, 78], ankle: [114, 126], farAnkle: [98, 112], farKnee: -1 }), props: [wheel([62, 123], 16), wheel([150, 123], 16), line([62, 123], [104, 120]), line([104, 120], [92, 84]), line([92, 84], [136, 80]), line([136, 80], [150, 123])] },
    { pose: body({ hip: [90, 80], torso: 52, hand: [134, 78], ankle: [98, 112], farAnkle: [114, 126], farKnee: -1 }), props: [wheel([62, 123], 16), wheel([150, 123], 16), line([62, 123], [104, 120]), line([104, 120], [92, 84]), line([92, 84], [136, 80]), line([136, 80], [150, 123])] },
  ),
  Rowing_Machine: frames(
    { pose: body({ hip: [112, 124], torso: 26, hand: [154, 112], ankle: [150, 128] }), props: [line([20, 134], [180, 134]), wheel([172, 116], 10), cable([172, 116])] },
    { pose: body({ hip: [98, 124], torso: -22, hand: [104, 104], elbow: 1, ankle: [150, 128] }), props: [line([20, 134], [180, 134]), wheel([172, 116], 10), cable([172, 116])] },
  ),
  Stair_Climber: frames(
    { pose: body({ hip: [104, 70], torso: 10, hand: [130, 66], ankle: [128, 106.5], farAnkle: [106, 122.5] }), props: [box([96, 124], [146, 139]), box([118, 108], [146, 124]), line([150, 139], [150, 60]), line([150, 60], [128, 64])] },
    { pose: body({ hip: [112, 56], torso: 10, hand: [134, 52], ankle: [128, 106.5], farAnkle: [112, 96], farKnee: -1 }), props: [box([96, 124], [146, 139]), box([118, 108], [146, 124]), line([150, 139], [150, 60]), line([150, 60], [130, 52])] },
  ),
  Jump_Rope: frames(
    { pose: { x: 100, y: STAND_Y - 2, torso: 0, arm: [160, 130], leg: [180, 180], foot: 140 }, props: [{ kind: 'rope' }] },
    { pose: { x: 100, y: STAND_Y - 8, torso: 0, arm: [160, 130], leg: [178, 182], foot: 150 }, props: [line([112, 86], [100, 22]), line([88, 86], [100, 22])] },
  ),
  Swimming: frames(
    { pose: { x: 82, y: 70, torso: 90, arm: [90, 90], farArm: [160, -150], leg: [-92, -86], farLeg: [-86, -94], foot: -90, farFoot: -90 }, props: [line([10, 62], [190, 62])] },
    { pose: { x: 82, y: 70, torso: 90, arm: [160, -150], farArm: [90, 90], leg: [-86, -94], farLeg: [-92, -86], foot: -90, farFoot: -90 }, props: [line([10, 62], [190, 62])] },
  ),
};
