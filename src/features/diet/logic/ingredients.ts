/**
 * My ingredients (the `foods` table) inside meals (pure, tested): matching an
 * item to a saved ingredient by name, searching, and which items to save.
 */
import type { MealItem } from '../types';

type Food = { id: string; name: string; serving: string; calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number | null; sugar_g: number | null };

const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u', é: 'e', è: 'e', ê: 'e', á: 'a', à: 'a', ä: 'a', ñ: 'n' };

/** Name key: trimmed, single spaces, lower case, Turkish/accented letters folded ("PINAR Dilim" = "pınar dilim"). */
export function ingredientKey(name: string): string {
  return name
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/i̇/g, 'i')
    .replace(/[çğıöşüâîûéèêáàäñ]/g, (ch) => FOLD[ch] ?? ch)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every word of the query appears in the name (folded). Empty query matches all. */
export function matchesIngredient(name: string, query: string): boolean {
  const n = ingredientKey(name);
  return ingredientKey(query)
    .split(' ')
    .filter(Boolean)
    .every((w) => n.includes(w));
}

/** The saved ingredient with this name, if any. */
export function findSaved<F extends Pick<Food, 'name'>>(foods: readonly F[], name: string): F | undefined {
  const k = ingredientKey(name);
  return k ? foods.find((f) => ingredientKey(f.name) === k) : undefined;
}

/** A meal item for one saved serving. */
export function foodToItem(f: Food): MealItem {
  return {
    name: f.name,
    amount: f.serving,
    calories: Number(f.calories),
    protein_g: Number(f.protein_g),
    carbs_g: Number(f.carbs_g),
    fat_g: Number(f.fat_g),
    fiber_g: f.fiber_g === null ? null : Number(f.fiber_g),
    sugar_g: f.sugar_g === null ? null : Number(f.sugar_g),
  };
}

/** Items ticked "Save ingredient" that aren't saved yet (one per name, with a name). */
export function ingredientsToSave(items: readonly MealItem[], foods: readonly Pick<Food, 'name'>[]): MealItem[] {
  const seen = new Set<string>();
  const out: MealItem[] = [];
  for (const i of items) {
    const k = ingredientKey(i.name);
    if (!i.saveIngredient || !k || seen.has(k) || findSaved(foods, i.name)) continue;
    seen.add(k);
    out.push(i);
  }
  return out;
}

/** Saved ingredients used in these items (each once): their "last used" moves up in lists and the AI prompt. */
export function usedIngredients<F extends Pick<Food, 'name'>>(items: readonly MealItem[], foods: readonly F[]): F[] {
  const out: F[] = [];
  for (const i of items) {
    const f = findSaved(foods, i.name);
    if (f && !out.includes(f)) out.push(f);
  }
  return out;
}
