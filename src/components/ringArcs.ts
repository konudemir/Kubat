/**
 * Day ring geometry (pure), in degrees (0 = 12 o'clock, clockwise). The circle is 9 equal parts:
 * the top third is the workout arc — or, when core workouts are tracked separately, a workout arc
 * (2 parts, left) and a core-workout arc (1 part, right);
 * calories and protein keep a third (3 parts) each.
 */

/** Half the gap between arcs, in degrees. */
const GAP = 7;

/** top = workout, core = core workout, right = protein, left = calories; whole = the unsplit top third. */
export const RING_ARCS = {
  whole: [-60 + GAP, 60 - GAP],
  top: [-60 + GAP, 20 - GAP],
  core: [20 + GAP, 60 - GAP],
  right: [60 + GAP, 180 - GAP],
  left: [180 + GAP, 300 - GAP],
} as const;
