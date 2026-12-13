/**
 * Caffeine & alcohol math (pure, tested).
 * - grams of ethanol = ml × ABV × 0.789 g/ml
 * - one standard drink = 10 g ethanol (WHO / Türkiye, most of the EU)
 * - caffeine guidance: ≤ 400 mg a day for healthy adults (EFSA 2015); half-life ~5 h
 */
import type { DrinkKind } from './catalog';

export const ETHANOL_DENSITY = 0.789;
export const STANDARD_DRINK_G = 10;
export const CAFFEINE_DAILY_LIMIT_MG = 400;
export const CAFFEINE_HALF_LIFE_H = 5;

export function alcoholGrams(volumeMl: number, abvPct: number): number {
  if (!(volumeMl > 0) || !(abvPct > 0)) return 0;
  return Math.round(volumeMl * (abvPct / 100) * ETHANOL_DENSITY * 10) / 10;
}

export const standardDrinks = (grams: number) => Math.round((grams / STANDARD_DRINK_G) * 10) / 10;

export type DrinkLike = {
  date: string;
  logged_at: string;
  kind: DrinkKind | string;
  caffeine_mg: number;
  alcohol_g: number;
  calories: number;
};

export type DayDrinks = { caffeineMg: number; alcoholG: number; standardDrinks: number; kcal: number; caffeineCount: number; alcoholCount: number };

export function dayTotals(drinks: readonly DrinkLike[], date: string): DayDrinks {
  const day = drinks.filter((d) => d.date === date);
  const caffeineMg = Math.round(day.reduce((s, d) => s + Number(d.caffeine_mg || 0), 0));
  const alcoholG = Math.round(day.reduce((s, d) => s + Number(d.alcohol_g || 0), 0) * 10) / 10;
  return {
    caffeineMg,
    alcoholG,
    standardDrinks: standardDrinks(alcoholG),
    kcal: Math.round(day.reduce((s, d) => s + Number(d.calories || 0), 0)),
    caffeineCount: day.filter((d) => Number(d.caffeine_mg) > 0).length,
    alcoholCount: day.filter((d) => Number(d.alcohol_g) > 0).length,
  };
}

/** Caffeine still in the body at `now` (mg), first-order elimination with a 5 h half-life. */
export function caffeineNow(drinks: readonly DrinkLike[], now: number): number {
  let mg = 0;
  for (const d of drinks) {
    const h = (now - Date.parse(d.logged_at)) / 3_600_000;
    if (h < 0 || h > 48 || !(Number(d.caffeine_mg) > 0)) continue;
    mg += Number(d.caffeine_mg) * Math.pow(0.5, h / CAFFEINE_HALF_LIFE_H);
  }
  return Math.round(mg);
}
