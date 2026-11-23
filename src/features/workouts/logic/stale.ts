import type { ActiveWorkout } from '../types';

/** A workout still open this long after it started is treated as forgotten. */
export const STALE_WORKOUT_MS = 6 * 60 * 60 * 1000;

/**
 * What to do with the in-progress workout when the app opens (pure, tested):
 * - 'none': nothing open, still recent, logging a past workout, or editing a saved one
 * - 'discard': forgotten and empty (no completed set) -> remove without asking
 * - 'ask': forgotten but has completed sets -> ask save or discard
 */
export function staleWorkoutAction(w: ActiveWorkout | null, now: number): 'none' | 'discard' | 'ask' {
  if (!w || w.editing || w.durationOverride) return 'none';
  if (now - w.startedAt <= STALE_WORKOUT_MS) return 'none';
  return w.exercises.some((e) => e.sets.some((s) => s.done)) ? 'ask' : 'discard';
}

/** Duration to save for a forgotten workout: up to its last completed set (at least a minute), not "until now". */
export function staleDurationSeconds(w: ActiveWorkout): number {
  const last = Math.max(w.startedAt, ...w.exercises.flatMap((e) => e.sets.map((s) => (s.done && s.completedAt ? s.completedAt : 0))));
  return Math.max(60, Math.round((last - w.startedAt) / 1000));
}
