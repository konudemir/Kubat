/**
 * Calories of a LOGGED gym workout, set by set (pure, tested).
 *
 * Why not one MET for the whole session: a gym hour is mostly rest. A single MET
 * (Compendium 3.5–6) can't tell 8 sets in 90 minutes from 25 sets in 45, or
 * curls from squats. Research on resistance exercise (Farinatti 2011; Scott et
 * al.; the 2024 Sports Medicine scoping review) shows the cost depends on:
 * - the muscle mass a set uses (leg press ≈ 1.7 × a chest fly for the same sets),
 * - time under load, with a large anaerobic share that O₂ alone misses (≈ 30–40 %),
 * - the recovery between sets (O₂ uptake stays well above resting for ~2 min),
 * - the extra burn after the session (EPOC).
 *
 * Model (net = on top of resting):
 * - Work: each set lasts reps × 3 s (10–90 s), or its logged time; the MET for
 *   that time depends on the exercise's muscle mass (anaerobic share included).
 *   Warm-up sets count half.
 * - Recovery: up to 2 min after each set at 3 MET, then the rest of the session
 *   at 1.5 MET (standing around, changing weights).
 * - Cardio sets (treadmill, bike, rower…): their minutes at the speed's MET
 *   (ACSM walk/run, cycling bands) or a typical machine MET.
 * - EPOC: +10 % of the strength part.
 * A typical hour of 18 upper-body sets lands near Compendium 3.5 MET; a hard leg
 * day near 4.5–5 MET — but now from what was actually done.
 */
import { KCAL_PER_KG_HOUR_PER_MET, metFromSpeed, usableSpeed } from './speed';

/** Muscle-mass group of an exercise: decides the MET while a set is being done. */
export type MassClass = 'large' | 'medium' | 'small' | 'core' | 'cardio';

/** MET during the working seconds of a set (includes the anaerobic share). */
export const WORK_MET: Record<Exclude<MassClass, 'cardio'>, number> = { large: 10, medium: 7.5, small: 5, core: 4.5 };
export const SECONDS_PER_REP = 3;
export const RECOVERY_SECONDS = 120;
export const RECOVERY_MET = 3;
export const IDLE_MET = 1.5;
export const EPOC_SHARE = 0.1;

const LARGE = new Set(['quadriceps', 'hamstrings', 'glutes', 'lower back']);
const MEDIUM = new Set(['chest', 'lats', 'middle back', 'shoulders', 'traps']);

export type ExerciseLike = { id: string; primaryMuscles: readonly string[]; tracking?: string; category?: string };

/** Which muscle-mass group an exercise belongs to (by its first matching primary muscle). */
export function massClass(e: ExerciseLike | undefined): MassClass {
  if (!e) return 'medium';
  if (e.tracking === 'cardio' || e.category === 'cardio') return 'cardio';
  const p = e.primaryMuscles;
  if (p.some((m) => LARGE.has(m))) return 'large';
  if (p.some((m) => MEDIUM.has(m))) return 'medium';
  if (p.includes('abdominals')) return 'core';
  return 'small';
}

/** Cardio machines / activities from the library: speed kind and a typical MET without a distance. */
const CARDIO: Record<string, { speed?: 'walk' | 'run' | 'cycle'; met: number }> = {
  Treadmill_Run: { speed: 'run', met: 9.0 },
  Running: { speed: 'run', met: 9.0 },
  Walking: { speed: 'walk', met: 3.5 },
  Incline_Walk: { met: 6.0 },
  Stationary_Bike: { speed: 'cycle', met: 6.8 },
  Cycling: { speed: 'cycle', met: 7.5 },
  Rowing_Machine: { met: 7.0 },
  Elliptical: { met: 5.0 },
};
const CARDIO_DEFAULT_MET = 6.0;

export type BurnSet = {
  exerciseId: string;
  cls: MassClass;
  setType: string;
  reps: number;
  durationSeconds?: number | null;
  distanceM?: number | null;
};

export type StrengthBurn = {
  /** net kcal on top of resting */
  net: number;
  workMinutes: number;
  sets: number;
};

/** Seconds a set kept the muscles working. */
export function setSeconds(s: BurnSet): number {
  if (s.durationSeconds && s.durationSeconds > 0) return Math.min(s.durationSeconds, s.cls === 'cardio' ? 4 * 3600 : 600);
  const reps = Math.max(0, s.reps || 0);
  return reps > 0 ? Math.min(90, Math.max(10, reps * SECONDS_PER_REP)) : 0;
}

function cardioMet(s: BurnSet, seconds: number): number {
  const info = CARDIO[s.exerciseId];
  if (info?.speed && s.distanceM && s.distanceM > 0 && seconds > 0) {
    const kmh = s.distanceM / 1000 / (seconds / 3600);
    if (usableSpeed(info.speed, kmh)) return metFromSpeed(info.speed, kmh);
  }
  return info?.met ?? CARDIO_DEFAULT_MET;
}

/** Net kcal for a workout's completed sets over `sessionSeconds` (0 = unknown: recovery only). */
export function strengthBurn(weightKg: number, sets: readonly BurnSet[], sessionSeconds: number): StrengthBurn {
  const perMetHour = KCAL_PER_KG_HOUR_PER_MET * weightKg;
  let strength = 0;
  let cardio = 0;
  let busy = 0;
  let recovery = 0;
  let n = 0;
  for (const s of sets) {
    const sec = setSeconds(s);
    if (sec <= 0) continue;
    n++;
    busy += sec;
    if (s.cls === 'cardio') {
      cardio += (Math.max(0, cardioMet(s, sec) - 1) * perMetHour * sec) / 3600;
      continue;
    }
    const share = s.setType === 'warmup' ? 0.5 : 1;
    strength += (share * (WORK_MET[s.cls] - 1) * perMetHour * sec) / 3600;
    recovery += share * RECOVERY_SECONDS;
  }
  // Recovery and idle time fill the rest of the session (never more than it).
  const free = sessionSeconds > 0 ? Math.max(0, sessionSeconds - busy) : recovery;
  const rec = Math.min(recovery, free);
  const idle = Math.max(0, free - rec);
  strength += ((RECOVERY_MET - 1) * perMetHour * rec) / 3600;
  if (recovery > 0) strength += ((IDLE_MET - 1) * perMetHour * idle) / 3600;
  const net = strength * (1 + EPOC_SHARE) + cardio;
  return { net, workMinutes: busy / 60, sets: n };
}

/** A workout counts as a core workout when more than this share of its working sets train the abs. */
export const CORE_WORKOUT_SHARE = 0.8;

/** True when > 80 % of the completed working sets are core exercises (abdominals as a primary muscle). */
export function isCoreWorkout(sets: readonly { exercise_id: string; set_type: string; done?: boolean }[], lookup: (id: string) => ExerciseLike | undefined): boolean {
  let all = 0;
  let core = 0;
  for (const s of sets) {
    if (s.done === false || s.set_type === 'warmup') continue;
    all++;
    if (lookup(s.exercise_id)?.primaryMuscles.includes('abdominals')) core++;
  }
  return all > 0 && core / all > CORE_WORKOUT_SHARE;
}

/** Ids of the core workouts among the sets' workouts (sets carry `workout_id`). */
export function coreWorkoutIds(sets: readonly { workout_id: string; exercise_id: string; set_type: string; done?: boolean }[], lookup: (id: string) => ExerciseLike | undefined): Set<string> {
  const by = new Map<string, (typeof sets)[number][]>();
  for (const s of sets) {
    const list = by.get(s.workout_id) ?? [];
    list.push(s);
    by.set(s.workout_id, list);
  }
  const out = new Set<string>();
  for (const [id, list] of by) if (isCoreWorkout(list, lookup)) out.add(id);
  return out;
}

/** Splits workouts into core and normal (gym) counts. */
export function splitWorkoutCounts(workouts: readonly { id: string }[], core: ReadonlySet<string>): { gym: number; core: number } {
  let c = 0;
  for (const w of workouts) if (core.has(w.id)) c++;
  return { gym: workouts.length - c, core: c };
}
