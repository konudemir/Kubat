/** Day ring geometry (pure): three equal arcs, a third each, in degrees (0 = 12 o'clock, clockwise). */

/** Half the gap between arcs, in degrees. */
const GAP = 7;

/** top = workout, right = protein, left = calories. */
export const RING_ARCS = {
  top: [-60 + GAP, 60 - GAP],
  right: [60 + GAP, 180 - GAP],
  left: [180 + GAP, 300 - GAP],
} as const;
