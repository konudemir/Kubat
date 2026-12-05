/**
 * Muscle map scoring (pure, tested).
 *
 * Each completed working set gives every muscle its weight for that exercise
 * (data/weights: 1 = direct set, 0.5 = indirect set …). The sum over a period,
 * divided by its length in weeks, is the "weekly sets" number the training
 * research is written in:
 *   - Schoenfeld, Ogborn & Krieger 2017 (J Sports Sci): ≥ 10 weekly sets per muscle grew
 *     clearly more than < 5; Baz-Valle 2022: 12–20 is a good range for trained people.
 *   - Pelland et al. 2025 (Sports Med): gains keep rising with volume but each extra set
 *     adds less (diminishing returns) — past ~20 recovery becomes the limit.
 *   - Spiering 2021 / Bickel 2011: about a third of the building volume (≈ 3–4 sets)
 *     maintains size and strength.
 *   - Schoenfeld 2016: training a muscle ≥ 2 days a week beats once (for equal volume
 *     the difference is small, so frequency is shown but doesn't change the level).
 * Warm-ups count 0, a drop set ½ (a short continuation of the set before it).
 * Timed holds count fully from 30 s; cardio counts lightly (30 min ≈ one set for the
 * muscles it uses), because it builds endurance far more than size.
 */
import { BODY_MUSCLES, type BodyMuscle, type MuscleWeights } from './regions';

export type StimulusSet = {
  exercise_id: string;
  set_type: string;
  done?: boolean;
  performed_at: string;
  reps?: number | null;
  duration_seconds?: number | null;
  distance_m?: number | null;
};

export type ExerciseMuscles = { weights: MuscleWeights; tracking?: string };

export type Level = 0 | 1 | 2 | 3 | 4;
export const LEVELS = [
  { level: 0, min: 0 },
  { level: 1, min: 0.01 }, // some work
  { level: 2, min: 4 }, // maintaining → growing
  { level: 3, min: 10 }, // growth zone
  { level: 4, min: 20.01 }, // very high
] as const;

export type MuscleScore = {
  muscle: BodyMuscle;
  /** Fractional sets in the period. */
  sets: number;
  /** Average per week. */
  perWeek: number;
  /** Days (local) this muscle got at least half a set. */
  days: number;
  /** Training days per week. */
  frequency: number;
  level: Level;
  /** Share of the maximum growth stimulus (diminishing-returns curve), 0–1. */
  stimulus: number;
  /** Exercises that contributed, biggest first. */
  contributors: { exerciseId: string; sets: number }[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function levelFor(perWeek: number): Level {
  let l: Level = 0;
  for (const x of LEVELS) if (perWeek >= x.min) l = x.level;
  return l;
}

/**
 * Diminishing-returns curve for weekly sets: 1 − e^(−sets/k), k chosen so 10 sets
 * ≈ 75 % and 20 sets ≈ 94 % of the reachable stimulus (shape of the Pelland 2025 fit).
 */
export const STIMULUS_K = 10 / Math.log(4);
export const stimulusFor = (perWeek: number) => (perWeek <= 0 ? 0 : 1 - Math.exp(-perWeek / STIMULUS_K));

/** How much one logged set counts before muscle weights (0 – 1). */
export function setCredit(s: StimulusSet, tracking: string | undefined): number {
  if (s.done === false || s.set_type === 'warmup') return 0;
  const type = s.set_type === 'drop' ? 0.5 : 1;
  if (tracking === 'cardio') {
    const min = (s.duration_seconds ?? 0) / 60;
    // No time logged: guess from distance at an easy pace (6 min/km), else one short session.
    const minutes = min > 0 ? min : s.distance_m ? (s.distance_m / 1000) * 6 : 15;
    return type * Math.min(2, minutes / 30);
  }
  if (tracking === 'duration') {
    const sec = s.duration_seconds ?? 0;
    return type * (sec > 0 ? Math.min(1, sec / 30) : 1);
  }
  if (s.reps != null && s.reps <= 0 && !s.duration_seconds) return 0;
  return type;
}

/** Local calendar day of a timestamp ("2026-12-05"). */
function localDay(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Scores every body muscle for the sets of a period `days` long (periods under a week count as a week). */
export function scoreMuscles(sets: readonly StimulusSet[], lookup: (exerciseId: string) => ExerciseMuscles | undefined, days: number): MuscleScore[] {
  const weeks = Math.max(1, days / 7);
  const total = new Map<BodyMuscle, number>();
  const byEx = new Map<BodyMuscle, Map<string, number>>();
  const perDay = new Map<BodyMuscle, Map<string, number>>();
  for (const s of sets) {
    const info = lookup(s.exercise_id);
    if (!info) continue;
    const credit = setCredit(s, info.tracking);
    if (credit <= 0) continue;
    const day = localDay(s.performed_at);
    for (const [m, w] of Object.entries(info.weights) as [BodyMuscle, number][]) {
      const v = credit * w;
      total.set(m, (total.get(m) ?? 0) + v);
      const ex = byEx.get(m) ?? new Map<string, number>();
      ex.set(s.exercise_id, (ex.get(s.exercise_id) ?? 0) + v);
      byEx.set(m, ex);
      const dm = perDay.get(m) ?? new Map<string, number>();
      dm.set(day, (dm.get(day) ?? 0) + v);
      perDay.set(m, dm);
    }
  }
  return BODY_MUSCLES.map((muscle) => {
    const n = total.get(muscle) ?? 0;
    const perWeek = n / weeks;
    const dayCount = [...(perDay.get(muscle)?.values() ?? [])].filter((v) => v >= 0.5).length;
    return {
      muscle,
      sets: round1(n),
      perWeek: round1(perWeek),
      days: dayCount,
      frequency: round1(dayCount / weeks),
      level: levelFor(round1(perWeek)),
      stimulus: stimulusFor(perWeek),
      contributors: [...(byEx.get(muscle)?.entries() ?? [])].map(([exerciseId, v]) => ({ exerciseId, sets: round1(v) })).sort((a, b) => b.sets - a.sets || a.exerciseId.localeCompare(b.exerciseId)),
    };
  });
}

/** The period choices on the muscle map. */
export type MapPeriod = 'week' | 'month' | 'year' | 'custom';
export const MAX_CUSTOM_DAYS = 3650;

/** Length in days of a period ending today (custom = the typed number, clamped 1 – 3650). */
export function periodDays(p: MapPeriod, custom: number): number {
  if (p === 'week') return 7;
  if (p === 'month') return 30;
  if (p === 'year') return 365;
  return Math.min(MAX_CUSTOM_DAYS, Math.max(1, Math.round(custom) || 1));
}
