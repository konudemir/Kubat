/** Pure strength math: e1RM, volume, PRs, previous-set lookup. */
import type { SetType } from '../types';

export type DoneSet = { weight_kg: number; reps: number; set_type?: SetType | string };

/** Epley estimated 1RM. 1 rep -> the weight itself; 0 reps/weight -> 0. */
export function estimate1RM(weightKg: number, reps: number): number {
  if (!(weightKg > 0) || !(reps > 0)) return 0;
  if (reps === 1) return round1(weightKg);
  return round1(weightKg * (1 + reps / 30));
}

const round1 = (n: number) => Math.round(n * 10) / 10;

const isWorking = (s: DoneSet) => s.set_type !== 'warmup';

/** Total volume (kg) = Σ weight × reps of working sets. */
export function totalVolume(sets: readonly DoneSet[]): number {
  return round1(sets.filter(isWorking).reduce((sum, s) => sum + Math.max(0, s.weight_kg) * Math.max(0, s.reps), 0));
}

/** Best set by e1RM (ties -> heavier weight). */
export function bestSet<T extends DoneSet>(sets: readonly T[]): T | null {
  let best: T | null = null;
  let bestE = -1;
  for (const s of sets) {
    if (!isWorking(s)) continue;
    const e = estimate1RM(s.weight_kg, s.reps);
    if (e > bestE || (e === bestE && best && s.weight_kg > best.weight_kg)) {
      best = s;
      bestE = e;
    }
  }
  return bestE > 0 ? best : null;
}

/**
 * Index of the PR set in `current` (best e1RM that beats `historicBestE1RM`),
 * or -1. No PR if there is no history (first time doing the exercise).
 */
export function prIndex(current: readonly DoneSet[], historicBestE1RM: number | null): number {
  if (historicBestE1RM === null || historicBestE1RM <= 0) return -1;
  let idx = -1;
  let bestE = historicBestE1RM;
  current.forEach((s, i) => {
    if (!isWorking(s)) return;
    const e = estimate1RM(s.weight_kg, s.reps);
    if (e > bestE + 1e-9) {
      bestE = e;
      idx = i;
    }
  });
  return idx;
}

export type HistorySet = DoneSet & { workout_id: string; performed_at: string; position: number };

/** Sets of the most recent workout that contains this exercise, in order. */
export function previousSets<T extends HistorySet>(history: readonly T[], excludeWorkoutId?: string): T[] {
  const others = history.filter((s) => s.workout_id !== excludeWorkoutId);
  if (!others.length) return [];
  const latest = others.reduce((a, b) => (b.performed_at > a.performed_at ? b : a));
  return others.filter((s) => s.workout_id === latest.workout_id).sort((a, b) => a.position - b.position);
}

/** Per-workout best e1RM over time (for the progress chart). */
export function e1rmTimeline(history: readonly HistorySet[]): { date: string; e1rm: number; weight: number; reps: number }[] {
  const byWorkout = new Map<string, HistorySet[]>();
  for (const s of history) {
    const list = byWorkout.get(s.workout_id) ?? [];
    list.push(s);
    byWorkout.set(s.workout_id, list);
  }
  const out: { date: string; e1rm: number; weight: number; reps: number }[] = [];
  for (const list of byWorkout.values()) {
    const b = bestSet(list);
    if (b) out.push({ date: list[0].performed_at, e1rm: estimate1RM(b.weight_kg, b.reps), weight: b.weight_kg, reps: b.reps });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Best historic e1RM, or null when there is no history. */
export function historicBest(history: readonly DoneSet[]): number | null {
  const b = bestSet(history);
  return b ? estimate1RM(b.weight_kg, b.reps) : null;
}
