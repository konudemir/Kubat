/**
 * Feature flags. Flip a flag and push (OTA) to turn a feature on/off.
 *
 * runs: GPS runs/walks. When false: no Runs entry anywhere in the UI, no
 * location permission prompts and the background location task is not
 * defined. All run code, routes (app/run/*), DB tables and data stay intact —
 * set it back to `true` to bring Runs back (entry points: Today card +
 * quick-add sheet tile).
 */
export const FEATURES = {
  runs: false,
} as const;
