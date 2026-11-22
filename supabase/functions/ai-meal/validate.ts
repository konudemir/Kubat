/**
 * Pure validation for the ai-meal function (no Deno/npm imports, so Jest can
 * test it: supabase/functions/ai-meal/__tests__/validate.test.ts).
 */
import { MAX_DESCRIPTION_CHARS } from './config.ts';

export const MAX_ITEMS = 40;
export const MAX_MEALS = 10;
export const MAX_NAME_CHARS = 120;
export const MAX_AMOUNT_CHARS = 60;
/** Upper bounds per item; anything above is not a plausible single food item. */
const LIMITS = { calories: 10000, protein_g: 1000, carbs_g: 2000, fat_g: 1000, fiber_g: 500, sugar_g: 2000 } as const;
export const MACRO_KEYS = Object.keys(LIMITS) as (keyof typeof LIMITS)[];

export type Macros = Record<(typeof MACRO_KEYS)[number], number>;
export type MealItem = { name: string; amount: string } & Macros;
export type ValidMeal = { name: string; saveAsMeal: boolean; items: MealItem[] };
/** `meals` is what the app reads; `items` (all meals flattened) + `total` keep older app builds working. */
export type Meal = { meals: ValidMeal[]; items: MealItem[]; total: Macros };

/** Control characters except tab/newline (stripped from user text before it goes to the model). */
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Validate the request body. Only the meal text is used; everything else is ignored. */
export function validateInput(body: unknown): { ok: true; description: string } | { ok: false; message: string } {
  const raw = body && typeof body === 'object' ? (body as { description?: unknown }).description : undefined;
  if (typeof raw !== 'string') return { ok: false, message: 'Describe your meal first.' };
  const description = raw.replace(CONTROL, '').trim();
  if (!description) return { ok: false, message: 'Describe your meal first.' };
  if (description.length > MAX_DESCRIPTION_CHARS) return { ok: false, message: `Keep the description under ${MAX_DESCRIPTION_CHARS} characters.` };
  return { ok: true, description };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function num(v: unknown, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) return null;
  return round1(v);
}

function str(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(CONTROL, '').trim();
  return s.length > 0 && s.length <= max ? s : null;
}

function validItems(items: unknown): MealItem[] | null {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) return null;
  const out: MealItem[] = [];
  for (const it of items) {
    if (!it || typeof it !== 'object') return null;
    const o = it as Record<string, unknown>;
    const name = str(o.name, MAX_NAME_CHARS);
    const amount = typeof o.amount === 'string' ? o.amount.replace(CONTROL, '').trim().slice(0, MAX_AMOUNT_CHARS) : null;
    if (name === null || amount === null) return null;
    const macros = {} as Macros;
    for (const k of MACRO_KEYS) {
      const v = num(o[k], LIMITS[k]);
      if (v === null) return null;
      macros[k] = v;
    }
    out.push({ name, amount, ...macros });
  }
  return out;
}

/**
 * Validate the model's JSON against the meal schema (types, lengths, ranges)
 * and recompute the total from the items. Accepts {"meals":[{name, saveAsMeal,
 * items}]} (current schema) or a bare {"items"} (one unnamed meal). Returns
 * null if anything is off. At most MAX_MEALS meals and MAX_ITEMS items in total.
 */
export function validateMeal(text: string): Meal | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const o = data as { meals?: unknown; items?: unknown };
  const meals: ValidMeal[] = [];
  if (o.meals !== undefined) {
    if (!Array.isArray(o.meals) || o.meals.length > MAX_MEALS) return null;
    for (const m of o.meals) {
      if (!m || typeof m !== 'object') return null;
      const mo = m as Record<string, unknown>;
      const items = validItems(mo.items);
      if (!items) return null;
      meals.push({ name: str(mo.name, MAX_NAME_CHARS) ?? 'Meal', saveAsMeal: mo.saveAsMeal === true, items });
    }
  } else {
    const items = validItems(o.items);
    if (!items) return null;
    meals.push({ name: 'Meal', saveAsMeal: false, items });
  }
  const all = meals.flatMap((m) => m.items);
  if (all.length > MAX_ITEMS) return null;
  const total = {} as Macros;
  for (const k of MACRO_KEYS) total[k] = round1(all.reduce((s, i) => s + i[k], 0));
  return { meals: meals.filter((m) => m.items.length), items: all, total };
}
