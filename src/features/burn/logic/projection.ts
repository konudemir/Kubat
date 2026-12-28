/**
 * Whole-day burn and deficit / surplus for the calorie card (pure, tested):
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
