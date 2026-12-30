/**
 * How macros follow the calorie goal (pure, tested): locked macros keep their grams, the rest of the
 * calories is shared by the others, either in the split they have now or by the user's percentages.
 */
import type { MacroKey, MacroPlan } from '@/lib/settings';
import { KCAL_PER_G, type MacroTargets } from './logic';

export const MACRO_KEYS: readonly MacroKey[] = ['protein_g', 'carbs_g', 'fat_g'];
const KCAL: Record<MacroKey, number> = { protein_g: KCAL_PER_G.protein, carbs_g: KCAL_PER_G.carbs, fat_g: KCAL_PER_G.fat };
/** One macro must stay free, or nothing could follow the calories. */
export const MAX_LOCKED = 2;

type Split = NonNullable<MacroPlan['split']>;

export const freeMacros = (plan: MacroPlan) => MACRO_KEYS.filter((k) => !plan.locked.includes(k));
const lockedKcal = (t: MacroTargets, plan: MacroPlan) => plan.locked.reduce((n, k) => n + t[k] * KCAL[k], 0);

/** Calories left for the macros that aren't locked (negative = the locked ones are already over the goal). */
export const restKcal = (t: MacroTargets, plan: MacroPlan) => t.calories - lockedKcal(t, plan);

/** Percent of the rest each free macro gets now (adds up to 100; equal parts when they are all 0). */
export function splitFromGrams(t: MacroTargets, plan: MacroPlan): Split {
  return normalize(Object.fromEntries(freeMacros(plan).map((k) => [k, t[k] * KCAL[k]])), plan);
}

function normalize(raw: Split, plan: MacroPlan): Split {
  const free = freeMacros(plan);
  const sum = free.reduce((n, k) => n + (raw[k] ?? 0), 0);
  return Object.fromEntries(free.map((k) => [k, sum > 0 ? ((raw[k] ?? 0) / sum) * 100 : 100 / free.length]));
}

/** Macros for a calorie goal under the plan. Without locks and percentages the current split is kept. */
export function fitMacros(t: MacroTargets, calories: number, plan: MacroPlan): MacroTargets {
  const next: MacroTargets = { ...t, calories: Math.max(0, Math.round(calories)) };
  const empty = MACRO_KEYS.every((k) => t[k] <= 0);
  if (next.calories <= 0 || (empty && !plan.split)) return next;
  const rest = Math.max(0, restKcal(next, plan));
  const split = plan.split ? normalize(plan.split, plan) : splitFromGrams(t, plan);
  for (const k of freeMacros(plan)) next[k] = Math.round((rest * (split[k] ?? 0)) / 100 / KCAL[k]);
  return next;
}

/** Lock or unlock a macro. Grams never change; percentages are re-read from them. */
export function toggleLock(t: MacroTargets, plan: MacroPlan, key: MacroKey): MacroPlan {
  const on = plan.locked.includes(key);
  if (!on && plan.locked.length >= MAX_LOCKED) return plan;
  const next: MacroPlan = { ...plan, locked: MACRO_KEYS.filter((k) => (k === key ? !on : plan.locked.includes(k))) };
  return next.split ? { ...next, split: splitFromGrams(t, next) } : next;
}

/** One free macro gets `pct` of the rest; the other free ones share what remains in their old proportion. */
export function setShare(plan: MacroPlan, key: MacroKey, pct: number): MacroPlan {
  const others = freeMacros(plan).filter((k) => k !== key);
  if (!plan.split || plan.locked.includes(key) || !others.length) return plan;
  const p = Math.min(100, Math.max(0, pct));
  const sum = others.reduce((n, k) => n + (plan.split?.[k] ?? 0), 0);
  const split: Split = { [key]: p };
  for (const k of others) split[k] = (100 - p) * (sum > 0 ? (plan.split[k] ?? 0) / sum : 1 / others.length);
  return { ...plan, split };
}

/** Typed grams: with percentages, a free macro's share follows and the others take the remainder. */
export function setGrams(t: MacroTargets, plan: MacroPlan, key: MacroKey, grams: number): { targets: MacroTargets; plan: MacroPlan } {
  const targets = { ...t, [key]: Math.max(0, Math.round(grams)) };
  if (!plan.split) return { targets, plan };
  const rest = restKcal(t, plan);
  const next = plan.locked.includes(key) || rest <= 0 ? plan : setShare(plan, key, (targets[key] * KCAL[key] * 100) / rest);
  return { targets: fitMacros(targets, t.calories, next), plan: next };
}

/** Whole percents that add up to exactly 100. */
export function shownShares(plan: MacroPlan): { key: MacroKey; pct: number }[] {
  if (!plan.split) return [];
  let left = 100;
  const free = freeMacros(plan);
  return free.map((key, i) => {
    const pct = i === free.length - 1 ? left : Math.min(left, Math.round(plan.split?.[key] ?? 0));
    left -= pct;
    return { key, pct };
  });
}

/** Plan from stored JSON; anything invalid = no locks, no percentages. */
export function readMacroPlan(v: unknown): MacroPlan {
  const o = (v && typeof v === 'object' ? v : {}) as { locked?: unknown; split?: unknown };
  const stored = Array.isArray(o.locked) ? (o.locked as unknown[]) : [];
  const plan: MacroPlan = { locked: MACRO_KEYS.filter((k) => stored.includes(k)).slice(0, MAX_LOCKED), split: null };
  if (!o.split || typeof o.split !== 'object') return plan;
  const raw = o.split as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : 0);
  return { ...plan, split: normalize(Object.fromEntries(MACRO_KEYS.map((k) => [k, num(raw[k])])), plan) };
}
