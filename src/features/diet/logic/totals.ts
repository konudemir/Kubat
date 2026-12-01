import { currentLang, type Lang } from '@/lib/i18n';
import { formatQty, parseQty } from './amount';
import type { Macros } from '../types';

const r1 = (n: number) => Math.round(n * 10) / 10;

export const ZERO_MACROS: Macros = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: null, sugar_g: null };

/** Sum macros. fiber/sugar stay null unless at least one item has them. */
export function sumMacros(items: readonly Partial<Macros>[]): Macros {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber: number | null = null;
  let sugar: number | null = null;
  for (const i of items) {
    calories += Number(i.calories) || 0;
    protein += Number(i.protein_g) || 0;
    carbs += Number(i.carbs_g) || 0;
    fat += Number(i.fat_g) || 0;
    if (i.fiber_g !== null && i.fiber_g !== undefined) fiber = (fiber ?? 0) + (Number(i.fiber_g) || 0);
    if (i.sugar_g !== null && i.sugar_g !== undefined) sugar = (sugar ?? 0) + (Number(i.sugar_g) || 0);
  }
  return {
    calories: r1(calories),
    protein_g: r1(protein),
    carbs_g: r1(carbs),
    fat_g: r1(fat),
    fiber_g: fiber === null ? null : r1(fiber),
    sugar_g: sugar === null ? null : r1(sugar),
  };
}

/** Scale macros by a portion multiplier (0.5x, 1.5x...). */
export function scaleMacros<T extends Macros>(item: T, factor: number): T {
  const f = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return {
    ...item,
    calories: r1(item.calories * f),
    protein_g: r1(item.protein_g * f),
    carbs_g: r1(item.carbs_g * f),
    fat_g: r1(item.fat_g * f),
    fiber_g: item.fiber_g === null || item.fiber_g === undefined ? item.fiber_g : r1(item.fiber_g * f),
    sugar_g: item.sugar_g === null || item.sugar_g === undefined ? item.sugar_g : r1(item.sugar_g * f),
  };
}

/**
 * An amount times a portion multiplier: "150 g" × 1.5 → "225 g", "2 slices (40 g)" × 2 →
 * "4 slices (80 g)" (stays editable); text without a number → "1.5 × a bowl".
 */
export function scaleAmount(amount: string, factor: number, lang: Lang = currentLang()): string {
  if (factor === 1) return amount;
  const q = parseQty(amount);
  if (q) return formatQty(q, q.key, q.value * factor, factor, lang);
  return amount ? `${r1(factor)} × ${amount}` : `${r1(factor)} ×`;
}

/** kcal implied by macros (4/4/9). Useful as a sanity check. */
export function kcalFromMacros(m: Pick<Macros, 'protein_g' | 'carbs_g' | 'fat_g'>): number {
  return Math.round(m.protein_g * 4 + m.carbs_g * 4 + m.fat_g * 9);
}

export type DayTotals = { day: string } & Macros;

/** Group items by day and sum. */
export function totalsByDay<T extends Partial<Macros> & { date: string }>(items: readonly T[]): Map<string, Macros> {
  const groups = new Map<string, T[]>();
  for (const i of items) {
    const g = groups.get(i.date) ?? [];
    g.push(i);
    groups.set(i.date, g);
  }
  const out = new Map<string, Macros>();
  for (const [day, list] of groups) out.set(day, sumMacros(list));
  return out;
}

/** A day is "on target" if calories are within ±tolerance of the target. */
export function isOnTarget(calories: number, target: number, tolerance = 0.1): boolean {
  if (target <= 0 || calories <= 0) return false;
  return Math.abs(calories - target) <= target * tolerance;
}

export type WeeklySummary = {
  loggedDays: number;
  avg: Macros;
  daysOnTarget: number;
};

/** Averages over days that have any food logged. `exclude` = days answered "not a full day of eating". */
export function weeklySummary(byDay: Map<string, Macros>, days: string[], calorieTarget: number, tolerance = 0.1, exclude?: ReadonlySet<string>): WeeklySummary {
  const logged = days.filter((d) => !exclude?.has(d)).map((d) => byDay.get(d)).filter((m): m is Macros => !!m && m.calories > 0);
  const n = logged.length || 1;
  const sum = sumMacros(logged);
  return {
    loggedDays: logged.length,
    avg: {
      calories: Math.round(sum.calories / n),
      protein_g: r1(sum.protein_g / n),
      carbs_g: r1(sum.carbs_g / n),
      fat_g: r1(sum.fat_g / n),
      fiber_g: sum.fiber_g === null ? null : r1((sum.fiber_g ?? 0) / n),
      sugar_g: sum.sugar_g === null ? null : r1((sum.sugar_g ?? 0) / n),
    },
    daysOnTarget: logged.filter((m) => isOnTarget(m.calories, calorieTarget, tolerance)).length,
  };
}
