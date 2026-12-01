/** Change an item's amount and scale its numbers with it (pure, tested). */
import { parseQty, qtyRatio } from './amount';

export type Amount = { value: number; unit: string };

/** "150 g" → {150, 'g'}; "1,5 cups" → {1.5, 'cups'}; "2" → {2, ''}. Null without a leading number. */
export function parseAmount(s: string): Amount | null {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(.*?)\s*$/.exec(s);
  if (!m) return null;
  const value = Number(m[1].replace(',', '.'));
  if (!(value > 0)) return null;
  return { value, unit: m[2].toLowerCase() };
}

export type Scalable = { amount: string; calories: string; protein_g: string; carbs_g: string; fat_g: string; fiber_g: string; sugar_g: string };

const num = (s: string) => Number(s.replace(',', '.'));
export const scaleField = (s: string, ratio: number, dp: number) => {
  if (s.trim() === '' || !Number.isFinite(num(s))) return s;
  const f = 10 ** dp;
  return String(Math.round(num(s) * ratio * f) / f);
};

/**
 * Ratio between two amounts: same unit ("150 g" → "200 g" = 1.333, "1 slice" → "2 slices" = 2)
 * or convertible ones ("1 tbsp" → "30 ml", "2 slices (40 g)" → "60 g"); else null.
 */
export function amountRatio(from: string, to: string): number | null {
  return qtyRatio(parseQty(from), parseQty(to));
}

/**
 * `base` with its amount set to `amount`; when both amounts have a number and
 * the same unit, kcal and grams scale by the same ratio (kcal whole, grams 1 dp).
 */
export function withAmount<T extends Scalable>(base: T, amount: string): T {
  const ratio = amountRatio(base.amount, amount);
  if (ratio === null || ratio === 1) return { ...base, amount };
  return {
    ...base,
    amount,
    calories: scaleField(base.calories, ratio, 0),
    protein_g: scaleField(base.protein_g, ratio, 1),
    carbs_g: scaleField(base.carbs_g, ratio, 1),
    fat_g: scaleField(base.fat_g, ratio, 1),
    fiber_g: scaleField(base.fiber_g, ratio, 1),
    sugar_g: scaleField(base.sugar_g, ratio, 1),
  };
}

/** Multiply every number of the item, including the amount's number ("150 g" × 2 → "300 g"). */
export function scaleBy<T extends Scalable>(base: T, factor: number): T {
  const a = parseAmount(base.amount);
  const amount = a ? `${Math.round(a.value * factor * 100) / 100}${a.unit ? ` ${a.unit}` : ''}` : base.amount;
  return {
    ...base,
    amount,
    calories: scaleField(base.calories, factor, 0),
    protein_g: scaleField(base.protein_g, factor, 1),
    carbs_g: scaleField(base.carbs_g, factor, 1),
    fat_g: scaleField(base.fat_g, factor, 1),
    fiber_g: scaleField(base.fiber_g, factor, 1),
    sugar_g: scaleField(base.sugar_g, factor, 1),
  };
}
