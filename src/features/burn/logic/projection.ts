/**
 * Burned so far + "by the end of the day" for the calorie card (pure, tested):
 * a full day of resting burn + digestion, the steps the person usually takes
 * and the workouts logged that day, compared with what was eaten.
 */
import type { BodyProfile } from '@/lib/settings';
import { summarize, type BurnProfile, type Entry } from './calc';

/** Typical daily steps for the activity level picked in setup (workouts come on top). */
export const STEPS_BY_ACTIVITY: Record<NonNullable<BodyProfile['activity']>, number> = { sedentary: 4000, light: 6000, moderate: 8000, active: 11000 };
export const DEFAULT_STEPS = 6000;
export const MAX_STEPS = 100000;

/** The user's own number, else a typical one for their activity level. */
export const usualSteps = (own: number | null, activity: BodyProfile['activity']) => own ?? (activity ? STEPS_BY_ACTIVITY[activity] : DEFAULT_STEPS);

export type DayProjection = {
  /** whole-day burn, rounded to 10 (an estimate) */
  burn: number;
  /** parts of `burn`; they add up to it */
  resting: number;
  steps: number;
  workouts: number;
  /** eaten − burn: negative = deficit, positive = surplus */
  balance: number;
};

export function projectDay(profile: BurnProfile, steps: number, entries: readonly Entry[], eaten: number): DayProjection {
  const s = summarize(profile, steps, 'normal', entries);
  const burn = Math.round(s.day / 10) * 10;
  const stepKcal = Math.round(s.steps.net);
  const workouts = Math.round(s.workouts + s.activities);
  return { burn, resting: burn - stepKcal - workouts, steps: stepKcal, workouts, balance: Math.round(eaten) - burn };
}

/** Steps are spread over a normal waking day. */
const WAKE_HOUR = 7;
const SLEEP_HOUR = 23;

export type BurnedSoFar = { total: number; resting: number; steps: number; workouts: number };

/** Part of a projected day already burned at `hour` (0–24, local; 24 = the day is over). Finished workouts count in full. */
export function burnedSoFar(p: DayProjection, hour: number): BurnedSoFar {
  const h = Math.min(24, Math.max(0, hour));
  const steps = Math.round(p.steps * Math.min(1, Math.max(0, (h - WAKE_HOUR) / (SLEEP_HOUR - WAKE_HOUR))));
  const total = Math.round((p.resting * (h / 24) + steps + p.workouts) / 10) * 10;
  // rounding leftovers go to resting so the parts add up
  return { total, resting: Math.max(0, total - steps - p.workouts), steps, workouts: p.workouts };
}

/** Local hour of `now` on `day`: 24 for a past day, 0 for a future one. */
export function hourOn(day: string, today: string, now: Date): number {
  if (day < today) return 24;
  if (day > today) return 0;
  return now.getHours() + now.getMinutes() / 60;
}
