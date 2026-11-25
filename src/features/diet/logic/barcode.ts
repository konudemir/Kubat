/** Open Food Facts product → a loggable food (pure, tested). Values per 100 g / 100 ml. */
import type { MealItem } from '../types';

export type ScannedFood = {
  code: string;
  name: string;
  brand: string | null;
  /** per 100 g (or ml) */
  per100: { calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number | null; sugar_g: number | null };
  /** grams (or ml) in one serving, when the label says */
  servingG: number | null;
  unit: 'g' | 'ml';
};

/** EAN-8, EAN-13, UPC-A/E: 6–14 digits. */
export const isBarcode = (s: string) => /^\d{6,14}$/.test(s.trim());

const n = (v: unknown): number | null => {
  const x = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(x) && x >= 0 ? x : null;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

/** The `product` object of `GET /api/v2/product/{code}` → ScannedFood, or null when it has no energy value. */
export function productToFood(code: string, product: unknown, lang: 'en' | 'tr'): ScannedFood | null {
  if (!product || typeof product !== 'object') return null;
  const p = product as Record<string, unknown>;
  const nut = (p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {}) as Record<string, unknown>;
  const kcal = n(nut['energy-kcal_100g']) ?? (n(nut['energy_100g']) !== null ? (n(nut['energy_100g']) as number) / 4.184 : null) ?? (n(nut['energy-kj_100g']) !== null ? (n(nut['energy-kj_100g']) as number) / 4.184 : null);
  if (kcal === null) return null;
  const str = (k: string) => (typeof p[k] === 'string' && (p[k] as string).trim() ? (p[k] as string).trim() : null);
  const name = (lang === 'tr' ? str('product_name_tr') : str('product_name_en')) ?? str('product_name') ?? str('product_name_en') ?? str('generic_name') ?? code;
  const brand = str('brands')?.split(',')[0].trim() ?? null;
  const qtyUnit = (str('serving_quantity_unit') ?? '').toLowerCase();
  const unit: 'g' | 'ml' = qtyUnit === 'ml' || /\bml\b/i.test(str('serving_size') ?? '') ? 'ml' : 'g';
  const serving = n(p.serving_quantity);
  return {
    code,
    name,
    brand,
    per100: {
      calories: Math.round(kcal),
      protein_g: r1(n(nut['proteins_100g']) ?? 0),
      carbs_g: r1(n(nut['carbohydrates_100g']) ?? 0),
      fat_g: r1(n(nut['fat_100g']) ?? 0),
      fiber_g: n(nut['fiber_100g']) === null ? null : r1(n(nut['fiber_100g']) as number),
      sugar_g: n(nut['sugars_100g']) === null ? null : r1(n(nut['sugars_100g']) as number),
    },
    servingG: serving && serving > 0 ? serving : null,
    unit,
  };
}

/** A meal item for `grams` of the food. */
export function itemFor(f: ScannedFood, grams: number): MealItem {
  const k = grams / 100;
  const opt = (v: number | null) => (v === null ? null : r1(v * k));
  return {
    name: f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? `${f.name} (${f.brand})` : f.name,
    amount: `${Math.round(grams * 10) / 10} ${f.unit}`,
    calories: Math.round(f.per100.calories * k),
    protein_g: r1(f.per100.protein_g * k),
    carbs_g: r1(f.per100.carbs_g * k),
    fat_g: r1(f.per100.fat_g * k),
    fiber_g: opt(f.per100.fiber_g),
    sugar_g: opt(f.per100.sugar_g),
  };
}
