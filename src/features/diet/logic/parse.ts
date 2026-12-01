import type { Macros, MealItem } from '../types';
import { sumMacros } from './totals';
import { t } from '@/lib/i18n';

/** One meal of the answer. `name` null = not given; `saveAsMeal` = keep as a regular (saved) meal. */
export type ParsedMeal = { name: string | null; saveAsMeal: boolean; items: MealItem[] };

export type ParseResult =
  | { ok: true; items: MealItem[]; total: Macros; warnings: string[]; meals: ParsedMeal[] }
  | { ok: false; error: string; raw: string };

/**
 * Parse a number that may come as a string with units or ranges:
 * 12 | "12" | "12.5 g" | "12,5" | "~250 kcal" | "10-12" (-> 11) | null -> 0.
 */
export function toNumber(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? round1(v) : 0;
  if (typeof v !== 'string') return 0;
  const s = v.replace(/,(?=\d)/g, '.').trim();
  const range = s.match(/(-?\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/);
  if (range) return round1((Number(range[1]) + Number(range[2])) / 2);
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return 0;
  const n = Number(m[0]);
  return Number.isFinite(n) && n > 0 ? round1(n) : 0;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function optNumber(v: unknown): number | null {
  if (v === undefined || v === null || v === '') return null;
  return toNumber(v);
}

/** First defined value among keys (case-insensitive). */
function pick(obj: Record<string, unknown>, keys: string[]): unknown {
  const lower = new Map(Object.keys(obj).map((k) => [k.toLowerCase(), k]));
  for (const k of keys) {
    const real = lower.get(k.toLowerCase());
    if (real !== undefined && obj[real] !== undefined) return obj[real];
  }
  return undefined;
}

function toItem(raw: unknown, index: number): MealItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const name = pick(o, ['name', 'food', 'item', 'description']);
  const amount = pick(o, ['amount', 'quantity', 'portion', 'serving', 'serving_size', 'size']);
  const nutrients = (pick(o, ['nutrition', 'macros', 'nutrients']) as Record<string, unknown> | undefined) ?? {};
  const get = (keys: string[]) => pick(o, keys) ?? pick(nutrients, keys);
  return {
    name: typeof name === 'string' && name.trim() ? name.trim() : t('Item {n}', { n: index + 1 }),
    amount: amount === undefined || amount === null ? '' : String(amount).trim(),
    calories: toNumber(get(['calories', 'kcal', 'calories_kcal', 'energy_kcal', 'energy'])),
    protein_g: toNumber(get(['protein_g', 'protein', 'proteins', 'protein_grams'])),
    carbs_g: toNumber(get(['carbs_g', 'carbs', 'carbohydrates', 'carbohydrates_g', 'carbs_grams', 'carb_g'])),
    fat_g: toNumber(get(['fat_g', 'fat', 'fats', 'total_fat', 'fat_grams'])),
    fiber_g: optNumber(get(['fiber_g', 'fiber', 'fibre', 'fibre_g', 'dietary_fiber'])),
    sugar_g: optNumber(get(['sugar_g', 'sugar', 'sugars', 'sugars_g'])),
    ...(toBool(pick(o, SAVE_INGREDIENT_KEYS)) ? { saveIngredient: true } : {}),
  };
}

const SAVE_INGREDIENT_KEYS = ['saveIngredient', 'save_ingredient', 'saveAsIngredient', 'save_as_ingredient', 'remember'];

/** Candidate JSON snippets: code fences first, then balanced {...} / [...] blocks. */
export function extractJsonCandidates(text: string): string[] {
  const out: string[] = [];
  const fence = /```(?:json|JSON|javascript|js)?\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fence.exec(text))) if (m[1].trim()) out.push(m[1].trim());
  // Outermost balanced blocks, in order of appearance ({...} or [...]).
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    const end = findBalancedEnd(text, i);
    if (end !== -1) {
      out.push(text.slice(i, end + 1));
      i = end;
    }
  }
  out.push(text.trim());
  return [...new Set(out)];
}

/** Index of the bracket closing the one at `start` (string-aware), or -1. */
function findBalancedEnd(s: string, start: number): number {
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    else if (ch === '}' || ch === ']') {
      if (stack.pop() !== ch) return -1;
      if (!stack.length) return i;
    }
  }
  return -1;
}

/** Light repairs for common AI/clipboard damage. */
function repair(s: string): string {
  return s
    .replace(/^﻿/, '')
    .replace(/[“”„″]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/ /g, ' ')
    .replace(/\/\/[^\n"]*$/gm, '') // line comments (not inside strings on that line)
    .replace(/,\s*([}\]])/g, '$1'); // trailing commas
}

function tryParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    try {
      return JSON.parse(repair(s));
    } catch {
      return undefined;
    }
  }
}

/** Find the items array in whatever shape came back. */
function findItems(v: unknown): unknown[] | null {
  if (Array.isArray(v)) return v;
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const direct = pick(o, ['items', 'foods', 'food_items', 'ingredients']);
  if (Array.isArray(direct)) return direct;
  for (const key of ['meal', 'result', 'data', 'nutrition']) {
    const inner = pick(o, [key]);
    const found = inner ? findItems(inner) : null;
    if (found) return found;
  }
  // A single item object
  if (pick(o, ['name']) !== undefined && pick(o, ['calories', 'kcal']) !== undefined) return [o];
  return null;
}

/** true / "true" / "yes" / 1 -> true. */
function toBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v === 1;
  if (typeof v === 'string') return ['true', 'yes', 'y', '1', 'save', 'regular'].includes(v.trim().toLowerCase());
  return false;
}

const SAVE_KEYS = ['saveAsMeal', 'save_as_meal', 'saveasmeal', 'save', 'regular', 'is_regular', 'isRegular'];
const MEAL_NAME_KEYS = ['name', 'title', 'meal', 'meal_name', 'mealName'];
const ITEM_KEYS = ['items', 'foods', 'food_items', 'ingredients'];

function mealName(o: Record<string, unknown>): string | null {
  const n = pick(o, MEAL_NAME_KEYS);
  return typeof n === 'string' && n.trim() ? n.trim() : null;
}

/** Meals in the answer: a "meals" array, or the whole answer as one meal. */
function findMeals(v: unknown): { name: string | null; saveAsMeal: boolean; raw: unknown[] }[] | null {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    const meals = pick(o, ['meals']);
    if (Array.isArray(meals)) {
      const out = meals.flatMap((m) => {
        if (!m || typeof m !== 'object') return [];
        const mo = m as Record<string, unknown>;
        const items = findItems(mo);
        return items ? [{ name: mealName(mo), saveAsMeal: toBool(pick(mo, SAVE_KEYS)), raw: items }] : [];
      });
      if (out.length) return out;
    }
    for (const key of ['result', 'data']) {
      const inner = pick(o, [key]);
      const found = inner && typeof inner === 'object' ? findMeals(inner) : null;
      if (found) return found;
    }
    const items = findItems(o);
    if (!items) return null;
    const isMeal = Array.isArray(pick(o, ITEM_KEYS));
    return [{ name: isMeal ? mealName(o) : null, saveAsMeal: toBool(pick(o, SAVE_KEYS)), raw: items }];
  }
  const items = findItems(v);
  return items ? [{ name: null, saveAsMeal: false, raw: items }] : null;
}

/**
 * Robustly parse an AI answer into meal items.
 * - extracts JSON from code fences / surrounding prose
 * - accepts numbers as strings ("12 g"), alternative key names
 * - recomputes totals from items (the AI's "total" is ignored but checked)
 */
export function parseMealJson(text: string): ParseResult {
  const raw = text ?? '';
  if (!raw.trim()) return { ok: false, error: t('Nothing to parse — paste the AI answer first.'), raw };
  for (const candidate of extractJsonCandidates(raw)) {
    const value = tryParse(candidate);
    if (value === undefined) continue;
    const found = findMeals(value);
    if (!found) continue;
    let n = 0;
    const meals: ParsedMeal[] = found
      .map((m) => ({ name: m.name, saveAsMeal: m.saveAsMeal, items: m.raw.map((r) => toItem(r, n++)).filter((x): x is MealItem => x !== null) }))
      .filter((m) => m.items.length > 0);
    const items = meals.flatMap((m) => m.items);
    if (!items.length) continue;
    const total = sumMacros(items);
    const warnings: string[] = [];
    const aiTotal = value && typeof value === 'object' && !Array.isArray(value) ? (pick(value as Record<string, unknown>, ['total', 'totals']) as Record<string, unknown> | undefined) : undefined;
    if (aiTotal && typeof aiTotal === 'object') {
      const aiCal = toNumber(pick(aiTotal, ['calories', 'kcal']));
      if (aiCal && Math.abs(aiCal - total.calories) > Math.max(20, total.calories * 0.05)) {
        warnings.push(t('AI total said {ai} kcal; using the sum of items ({sum} kcal).', { ai: aiCal, sum: Math.round(total.calories) }));
      }
    }
    if (items.every((i) => i.calories === 0)) warnings.push(t('All calories are 0 — double-check the numbers.'));
    return { ok: true, items, total, warnings, meals };
  }
  return {
    ok: false,
    error: t('Couldn’t find valid meal JSON in the pasted text. Make sure you copied the AI’s whole answer.'),
    raw,
  };
}
