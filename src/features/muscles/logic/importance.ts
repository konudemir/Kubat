/**
 * How much each muscle matters for an all-round physique and strength, and how a muscle is
 * colored on the map (pure, tested).
 *
 * key (1)     the big prime movers every program should cover: chest, lats, middle back, quads,
 *             hamstrings, glutes, side delts (shoulder width — presses barely reach them)
 * support (0.6) worth direct work but often trained indirectly: upper chest, rear delts, biceps,
 *             triceps, calves, abs, lower back, traps
 * minor (0.3) usually covered by compound lifts: front delts, forearms, obliques, inner/outer hips
 * neck (0)    optional; never shown as missed
 * (Guidelines ask for every major muscle group trained ≥ 2 days a week — ACSM 2009, WHO 2020.)
 */
import type { BodyMuscle } from './regions';
import type { Level, MuscleScore } from './stimulus';

export type Importance = 'key' | 'support' | 'minor' | 'optional';
export const IMPORTANCE_WEIGHT: Record<Importance, number> = {
  key: 1,
  support: 0.6,
  minor: 0.3,
  optional: 0,
};

export const MUSCLE_IMPORTANCE: Record<BodyMuscle, Importance> = {
  chest: 'key',
  lats: 'key',
  midBack: 'key',
  quads: 'key',
  hamstrings: 'key',
  glutes: 'key',
  sideDelts: 'key',
  upperChest: 'support',
  rearDelts: 'support',
  biceps: 'support',
  triceps: 'support',
  calves: 'support',
  abs: 'support',
  lowerBack: 'support',
  traps: 'support',
  frontDelts: 'minor',
  forearms: 'minor',
  obliques: 'minor',
  adductors: 'minor',
  abductors: 'minor',
  neck: 'optional',
};

export const importanceOf = (m: BodyMuscle) => IMPORTANCE_WEIGHT[MUSCLE_IMPORTANCE[m]];

export type ToneColor = 'danger' | 'warning' | 'workouts';
export type MuscleTone = { color: ToneColor; opacity: number } | null;

/**
 * Fill of a muscle: missed (no sets) = red, under 4 sets a week = amber — both stronger the more
 * important the muscle is; trained = the workouts color, stronger with volume. null = plain body.
 */
export function muscleTone(level: Level, importance: number): MuscleTone {
  if (level === 0) return importance > 0 ? { color: 'danger', opacity: round(0.3 + 0.55 * importance) } : null;
  if (level === 1)
    return {
      color: 'warning',
      opacity: round(0.35 + 0.45 * Math.max(importance, 0.3)),
    };
  if (level === 2) return { color: 'workouts', opacity: 0.5 };
  if (level === 3) return { color: 'workouts', opacity: 0.85 };
  return { color: 'workouts', opacity: 1 };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Muscles under 4 sets a week (missed or barely trained), most important and least trained first. */
export function muscleGaps(scores: readonly MuscleScore[]): MuscleScore[] {
  return scores.filter((s) => s.level <= 1 && importanceOf(s.muscle) > 0).sort((a, b) => importanceOf(b.muscle) - importanceOf(a.muscle) || a.perWeek - b.perWeek || a.muscle.localeCompare(b.muscle));
}

/**
 * Coverage 0–1: the importance-weighted share of muscles getting at least maintenance volume
 * (4+ sets a week). Muscles below that count by how far they got (2 sets = half credit).
 */
export function coverage(scores: readonly MuscleScore[]): number {
  let total = 0;
  let got = 0;
  for (const s of scores) {
    const w = importanceOf(s.muscle);
    total += w;
    got += w * Math.min(1, s.perWeek / 4);
  }
  return total > 0 ? got / total : 0;
}
