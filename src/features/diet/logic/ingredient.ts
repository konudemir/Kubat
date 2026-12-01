/**
 * Editing one ingredient of a meal (pure, tested). Every change of amount scales
 * kcal and macros from the item's `base` — the numbers it had when it was loaded
 * (AI answer, saved ingredient, earlier log) or last typed by hand — so stepping
 * 1 → 2 → 1 slices always lands on the same numbers (no rounding drift).
 */
import { formatQty, parseQty, qtyRatio, ratioFor, roundConverted, roundQty, stepQty, valueIn, type Qty } from './amount';
import { scaleField, type Scalable } from './scale';

export type Editable = Scalable & { base?: Scalable | null };
type Lang = 'en' | 'tr';

export const snapshot = (i: Scalable): Scalable => ({
  amount: i.amount,
  calories: i.calories,
  protein_g: i.protein_g,
  carbs_g: i.carbs_g,
  fat_g: i.fat_g,
  fiber_g: i.fiber_g,
  sugar_g: i.sugar_g,
});

/** The base numbers + its parsed amount; falls back to the item itself. */
function baseOf(item: Editable): { base: Scalable; q: Qty | null } {
  const base = item.base ?? snapshot(item);
  return { base, q: parseQty(base.amount) };
}

function numbersFrom(base: Scalable, ratio: number) {
  return {
    calories: scaleField(base.calories, ratio, 0),
    protein_g: scaleField(base.protein_g, ratio, 1),
    carbs_g: scaleField(base.carbs_g, ratio, 1),
    fat_g: scaleField(base.fat_g, ratio, 1),
    fiber_g: scaleField(base.fiber_g, ratio, 1),
    sugar_g: scaleField(base.sugar_g, ratio, 1),
  };
}

/** Current amount as number + unit (null = free text like "a handful"). */
export const quantityOf = (item: Scalable): Qty | null => parseQty(item.amount);

/** Set the amount to `value` in its current unit; numbers follow. */
export function setQuantity<T extends Editable>(item: T, value: number, lang: Lang): T {
  const cur = parseQty(item.amount);
  if (!cur || !(value > 0)) return item;
  const v = roundQty(value, cur.key);
  let { base, q } = baseOf(item);
  let r = q ? ratioFor(q, cur.key, v) : null;
  if (r === null || !q) {
    // The current unit doesn't convert to the base (typed by hand): it becomes the base.
    base = snapshot(item);
    q = cur;
    r = v / cur.value;
  }
  return { ...item, ...numbersFrom(base, r), amount: formatQty(q, cur.key, v, r, lang), base };
}

/** One +/− step in the current unit. */
export function stepItem<T extends Editable>(item: T, dir: 1 | -1, lang: Lang): T {
  const cur = parseQty(item.amount);
  return cur ? setQuantity(item, stepQty(cur.key, cur.value, dir), lang) : item;
}

/** Multiply the amount (½×, 2×…). */
export function multiplyItem<T extends Editable>(item: T, factor: number, lang: Lang): T {
  const cur = parseQty(item.amount);
  return cur ? setQuantity(item, cur.value * factor, lang) : item;
}

/** Show the same amount in another unit ("2 slices (40 g)" → "40 g"); numbers stay. */
export function setUnit<T extends Editable>(item: T, key: string, lang: Lang): T {
  const cur = parseQty(item.amount);
  if (!cur || cur.key === key) return item;
  let { base, q } = baseOf(item);
  let r = qtyRatio(q, cur);
  if (r === null || !q) {
    base = snapshot(item);
    q = cur;
    r = 1;
  }
  const raw = valueIn(q, r, key);
  if (raw === null || !(raw > 0)) return item;
  const v = roundConverted(raw, key);
  const r2 = ratioFor(q, key, v) ?? r;
  return { ...item, ...numbersFrom(base, r2), amount: formatQty(q, key, v, r2, lang), base };
}

/** Amount typed by hand: numbers follow when it compares to the base, else only the text changes. */
export function typeAmount<T extends Editable>(item: T, text: string): T {
  const { base, q } = baseOf(item);
  const r = qtyRatio(q, parseQty(text));
  return r === null ? { ...item, amount: text, base } : { ...item, ...numbersFrom(base, r), amount: text, base };
}

/** A number typed by hand becomes the new truth for the current amount. */
export function setNumber<T extends Editable>(item: T, field: Exclude<keyof Scalable, 'amount'>, value: string): T {
  const next = { ...item, [field]: value };
  return { ...next, base: snapshot(next) };
}
