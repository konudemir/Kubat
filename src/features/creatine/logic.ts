/**
 * Creatine inside meals (pure, tested): a meal item named "Creatine" / "Kreatin"
 * (any brand, e.g. "Creatine monohydrate") marks that day as creatine taken.
 */
import { ingredientKey } from '@/features/diet/logic/ingredients';
import { parseQty } from '@/features/diet/logic/amount';

/** "creatine", "creatin", "kreatin" as a whole word — not "creatinine". */
const CREATINE_WORD = /(^|[^a-z])(creatine?|kreatin)([^a-z]|$)/;

export function isCreatineItem(name: string): boolean {
  return CREATINE_WORD.test(ingredientKey(name));
}

/** Grams in an amount like "5 g", "1 scoop (5 g)", "5000 mg"; null when unknown. */
export function creatineGrams(amount: string | null | undefined): number | null {
  const text = (amount ?? '').trim();
  const mg = /^(\d+(?:[.,]\d+)?)\s*mg\b/i.exec(text);
  if (mg) return Math.round((Number(mg[1].replace(',', '.')) / 1000) * 10) / 10;
  const q = parseQty(text);
  if (!q) return null;
  if (q.key === 'g') return q.value;
  if (q.key === 'kg') return q.value * 1000;
  if (q.eq?.key === 'g') return q.eq.value;
  return null;
}

/**
 * The creatine in a meal: `null` = none; else the total dose in grams
 * (`dose` null when no item says how much — the setup dose is used then).
 */
export function creatineInItems(items: readonly { name: string; amount?: string | null }[]): { dose: number | null } | null {
  const found = items.filter((i) => isCreatineItem(i.name));
  if (!found.length) return null;
  const grams = found.map((i) => creatineGrams(i.amount));
  if (grams.some((g) => g === null)) return { dose: null };
  const total = grams.reduce<number>((s, g) => s + (g ?? 0), 0);
  return { dose: total > 0 ? Math.round(total * 10) / 10 : null };
}
