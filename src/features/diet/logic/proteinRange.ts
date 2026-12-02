/**
 * Personal protein range (pure, tested) — what the protein bar on Today / Diet shows.
 *
 * Range in g per kg of a reference body weight:
 *   - 1.6–2.2 g/kg for maintaining or gaining (the usual range for people who train),
 *   - 1.8–2.4 g/kg while losing weight (a bit more protects muscle in a deficit).
 * Reference weight: the current weight, except for a BMI of 30 or more, where the
 * "adjusted" weight is used (weight at BMI 25 + 40 % of the excess) — g/kg ranges are
 * meant for lean mass, so the raw weight would overshoot.
 *
 * This only DRAWS a band. The daily protein goal (settings.targets.protein_g) and every
 * rule that uses it (calendar ring, adherence, check-in) stay exactly as they are.
 */
import type { Goal } from '@/features/onboarding/logic/plan';

export const PROTEIN_RANGE_G_PER_KG: Record<Goal, { min: number; max: number }> = {
  lose: { min: 1.8, max: 2.4 },
  maintain: { min: 1.6, max: 2.2 },
  gain: { min: 1.6, max: 2.2 },
};
/** From this BMI on, use the adjusted body weight. */
const ADJUST_FROM_BMI = 30;
const REFERENCE_BMI = 25;
const EXCESS_SHARE = 0.4;

export type ProteinRange = { min: number; max: number; perKg: { min: number; max: number }; referenceKg: number };

/** Body weight the g/kg range is applied to. */
export function referenceWeightKg(weightKg: number, heightCm: number | null): number {
  if (!heightCm || !(heightCm > 0)) return weightKg;
  const m = heightCm / 100;
  if (weightKg / (m * m) < ADJUST_FROM_BMI) return weightKg;
  const lean = REFERENCE_BMI * m * m;
  return lean + EXCESS_SHARE * (weightKg - lean);
}

/** Grams per day (rounded to 5 g), or null without a usable weight. */
export function proteinRange(weightKg: number | null, heightCm: number | null, goal: Goal | null): ProteinRange | null {
  if (!weightKg || !(weightKg > 0)) return null;
  const perKg = PROTEIN_RANGE_G_PER_KG[goal ?? 'maintain'];
  const ref = referenceWeightKg(weightKg, heightCm);
  const r5 = (n: number) => Math.round(n / 5) * 5;
  return { min: r5(ref * perKg.min), max: r5(ref * perKg.max), perKg, referenceKg: Math.round(ref * 10) / 10 };
}

export type ProteinStatus =
  /** Below the range: `toMin` g until the range starts, `toMax` until its top. */
  | { kind: 'below'; toMin: number; toMax: number }
  /** Inside the range: `room` g more is still useful. */
  | { kind: 'in'; room: number }
  /** Past the top: more adds little. */
  | { kind: 'above'; over: number };

export function proteinStatus(eaten: number, range: { min: number; max: number }): ProteinStatus {
  const g = Math.max(0, Math.round(eaten));
  if (g < range.min) return { kind: 'below', toMin: range.min - g, toMax: range.max - g };
  if (g <= range.max) return { kind: 'in', room: range.max - g };
  return { kind: 'above', over: g - range.max };
}

/** Scale of the bar: a little past the largest of range top, goal and eaten. */
export function proteinScaleMax(eaten: number, range: { max: number } | null, goal: number): number {
  return Math.max(1, Math.max(range?.max ?? 0, goal, eaten) * 1.15);
}
