/**
 * Pose builder: place the hip and torso, then say where the hands and ankles
 * go; elbows/knees are solved with inverse kinematics. Keeps new figures easy
 * to author and physically sensible (hands on the bar, feet on the floor).
 */
import { GROUND, ik, LEN, shoulderOf, type Pose, type Pt } from './skeleton';

/** Ankle height when the foot rests flat on the floor. */
export const FLOOR = GROUND - 1.5;

export type BodySpec = {
  hip: Pt;
  torso: number;
  /** Hand targets (near / far). Omit to give explicit arm angles. */
  hand?: Pt;
  farHand?: Pt;
  arm?: [number, number];
  farArm?: [number, number];
  /** 1 = elbow behind the shoulder→hand line (default), -1 = in front. */
  elbow?: 1 | -1;
  /** Ankle targets (near / far). Omit to give explicit leg angles. */
  ankle?: Pt;
  farAnkle?: Pt;
  leg?: [number, number];
  farLeg?: [number, number];
  /** -1 = knee in front of the hip→ankle line (default), 1 = behind. */
  knee?: 1 | -1;
  farKnee?: 1 | -1;
  foot?: number;
  farFoot?: number;
};

export function body(b: BodySpec): Pose {
  const sh = shoulderOf(b.hip, b.torso);
  const elbow = b.elbow ?? 1;
  const arm = b.hand ? ik(sh, b.hand, LEN.upperArm, LEN.forearm, elbow) : (b.arm ?? [180, 180]);
  const farArm = b.farHand ? ik(sh, b.farHand, LEN.upperArm, LEN.forearm, elbow) : b.farArm;
  const leg = b.ankle ? ik(b.hip, b.ankle, LEN.thigh, LEN.shin, b.knee ?? -1) : (b.leg ?? [180, 180]);
  const farLeg = b.farAnkle ? ik(b.hip, b.farAnkle, LEN.thigh, LEN.shin, b.farKnee ?? b.knee ?? -1) : b.farLeg;
  return {
    x: b.hip[0],
    y: b.hip[1],
    torso: b.torso,
    arm,
    leg,
    ...(farArm ? { farArm } : {}),
    ...(farLeg ? { farLeg } : {}),
    ...(b.foot !== undefined ? { foot: b.foot } : {}),
    ...(b.farFoot !== undefined ? { farFoot: b.farFoot } : {}),
  };
}

/** Standing hip height: legs straight, feet flat. */
export const STAND_Y = FLOOR - LEN.thigh - LEN.shin;
