/**
 * Goals: the single source for every target the app compares against
 * (rings, bars, calendar markers, "on target" checks, water buttons).
 * Pure + tested. Read them in components with `useGoals()`.
 */
import type { WaterUnit } from '@/lib/units';
import { waterFromDisplay } from '@/lib/units';

export type MacroTargets = { calories: number; protein_g: number; carbs_g: number; fat_g: number };

export type Goals = MacroTargets & {
  waterMl: number;
  /** Weekly workout goal; with `splitCore` it counts only normal (gym) workouts. */
  workoutsPerWeek: number;
  /** Core workouts are tracked on their own (calendar ring split, own weekly goal). */
  splitCore: boolean;
  /** Weekly core-workout goal (only meaningful with `splitCore`). */
  coreWorkoutsPerWeek: number;
  /** "On target" = calories within ± this share of the goal (0.1 = ±10 %). */
  onTarget: number;
  /** Water quick-add buttons in ml. */
  waterSmallMl: number;
  waterLargeMl: number;
};

export type GoalSettings = {
  targets: MacroTargets;
  waterGoalMl: number;
  workoutsPerWeek: number;
  splitCore?: boolean;
  coreWorkoutsPerWeek?: number;
  onTargetPct: number;
  waterPresetsMl: { small: number; large: number } | null;
  units: { water: WaterUnit };
};

export const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;
export const DEFAULT_WORKOUTS_PER_WEEK = 3;
export const DEFAULT_CORE_WORKOUTS_PER_WEEK = 2;
export const DEFAULT_ON_TARGET_PCT = 10;

/** Default water buttons for a unit: 250/500 ml or 8/16 fl oz. */
export function defaultWaterButtons(unit: WaterUnit): { small: number; large: number } {
  if (unit === 'floz') return { small: Math.round(waterFromDisplay(8, 'floz')), large: Math.round(waterFromDisplay(16, 'floz')) };
  return { small: 250, large: 500 };
}

/** Resolve settings into the goals every screen reads. */
export function goalsFromSettings(s: GoalSettings): Goals {
  const water = s.waterPresetsMl ?? defaultWaterButtons(s.units.water);
  return {
    ...s.targets,
    waterMl: s.waterGoalMl,
    workoutsPerWeek: s.workoutsPerWeek,
    splitCore: !!s.splitCore,
    coreWorkoutsPerWeek: clamp(s.coreWorkoutsPerWeek ?? DEFAULT_CORE_WORKOUTS_PER_WEEK, 1, 14),
    onTarget: clamp(s.onTargetPct, 1, 50) / 100,
    waterSmallMl: water.small,
    waterLargeMl: water.large,
  };
}

/** Calories the macros add up to (4/4/9). */
export function macroKcal(t: Pick<MacroTargets, 'protein_g' | 'carbs_g' | 'fat_g'>): number {
  return t.protein_g * KCAL_PER_G.protein + t.carbs_g * KCAL_PER_G.carbs + t.fat_g * KCAL_PER_G.fat;
}

/** Share of the calorie goal each macro provides, in whole percent. */
export function macroPercents(t: MacroTargets): { protein: number; carbs: number; fat: number } {
  const base = t.calories > 0 ? t.calories : macroKcal(t) || 1;
  const pct = (g: number, k: number) => Math.round(((g * k) / base) * 100);
  return { protein: pct(t.protein_g, KCAL_PER_G.protein), carbs: pct(t.carbs_g, KCAL_PER_G.carbs), fat: pct(t.fat_g, KCAL_PER_G.fat) };
}

/**
 * New calorie goal → macros scaled by the same factor, so their split stays
 * the same. Grams are whole numbers; the macros end up within a few kcal of
 * the new goal.
 */
export function rescaleMacros(t: MacroTargets, newCalories: number): MacroTargets {
  const cal = Math.max(0, Math.round(newCalories));
  const from = macroKcal(t);
  if (from <= 0 || cal <= 0) return { ...t, calories: cal };
  const f = cal / from;
  return { calories: cal, protein_g: Math.round(t.protein_g * f), carbs_g: Math.round(t.carbs_g * f), fat_g: Math.round(t.fat_g * f) };
}

/** Do the macros differ from the calorie goal by more than `tolerance`? (offer to rescale) */
export function macrosOutOfSync(t: MacroTargets, tolerance = 0.05): boolean {
  if (t.calories <= 0) return false;
  return Math.abs(macroKcal(t) - t.calories) > t.calories * tolerance;
}

/** Workouts this week vs the weekly goal (0..1 progress, done flag). */
export function weekProgress(count: number, goal: number): { count: number; goal: number; pct: number; done: boolean } {
  const g = Math.max(1, Math.round(goal));
  return { count, goal: g, pct: Math.min(1, count / g), done: count >= g };
}

/** Distance to the goal weight in kg (positive = still to lose/gain), null when not set. */
export function toGoalWeight(currentKg: number | null, goalKg: number | null): number | null {
  if (currentKg === null || goalKg === null || !(goalKg > 0)) return null;
  return Math.round(Math.abs(currentKg - goalKg) * 10) / 10;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));

/** Suggested weekly workouts for a goal (strength work supports every goal; gaining needs a bit more volume). */
export function recommendedWorkoutsPerWeek(goal: 'lose' | 'maintain' | 'gain' | null): number {
  return goal === 'gain' ? 4 : DEFAULT_WORKOUTS_PER_WEEK;
}

/** All workouts' weekly goal: gym + core when they are split, else the one goal. */
export const totalWorkoutGoal = (g: Pick<Goals, 'workoutsPerWeek' | 'splitCore' | 'coreWorkoutsPerWeek'>) => g.workoutsPerWeek + (g.splitCore ? g.coreWorkoutsPerWeek : 0);
