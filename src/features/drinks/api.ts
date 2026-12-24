/** Caffeine & alcohol log (offline queue via src/lib/db.ts). */
import { fetchAll, remove, save, useRows } from '@/lib/db';
import type { DrinkLogRow, MealEntryItemRow } from '@/lib/db-types';
import { toDay } from '@/lib/dates';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { logMeal } from '@/features/diet/api/mutations';
import { slotForTime } from '@/features/diet/types';
import { alcoholGrams } from './logic/calc';
import type { DrinkKind } from './logic/catalog';
import { cmp } from '@/lib/order';

export function useDrinkLogs() {
  return useRows({
    table: 'drink_logs',
    key: ['all'],
    fetch: () => fetchAll<DrinkLogRow>((f, tv) => supabase.from('drink_logs').select('*').order('logged_at').range(f, tv)),
    match: () => true,
    sort: (a, b) => cmp(a.logged_at, b.logged_at),
  });
}

export type DrinkInput = {
  kind: DrinkKind;
  name: string;
  volumeMl: number;
  abvPct?: number | null;
  caffeineMg?: number;
  kcal: number;
  /** Macros for the food log (else carbs = kcal not from alcohol / 4). */
  macros?: { protein_g: number; carbs_g: number; fat_g: number };
  loggedAt: Date;
  /** Also log its calories as a meal in the food log. */
  toFoodLog: boolean;
};

/** A drink row (not saved). The promille page builds these for "what if" drinks. */
export function drinkRow(input: DrinkInput, id = newId()): DrinkLogRow {
  const now = new Date().toISOString();
  const alcohol = input.kind === 'alcohol' ? alcoholGrams(input.volumeMl, input.abvPct ?? 0) : 0;
  return {
    id,
    user_id: currentUserId() ?? '',
    date: toDay(input.loggedAt),
    logged_at: input.loggedAt.toISOString(),
    kind: input.kind,
    name: input.name.trim().slice(0, 120),
    volume_ml: Math.max(0, Math.round(input.volumeMl)),
    abv_pct: input.kind === 'alcohol' ? (input.abvPct ?? 0) : null,
    caffeine_mg: Math.max(0, Math.round(input.caffeineMg ?? 0)),
    alcohol_g: alcohol,
    calories: Math.max(0, Math.round(input.kcal)),
    meal_entry_id: null,
    created_at: now,
    updated_at: now,
  };
}

/** Save a drink row; with `toFoodLog` its calories also go into the food log as a meal. */
export function saveDrink(row: DrinkLogRow, opts: { toFoodLog: boolean; macros?: DrinkInput['macros'] }) {
  let mealId = row.meal_entry_id;
  if (opts.toFoodLog && !mealId && row.calories > 0) {
    const fromAlcohol = Number(row.alcohol_g) * 7;
    const macros = opts.macros ?? { protein_g: 0, carbs_g: Math.max(0, Math.round(((row.calories - fromAlcohol) / 4) * 10) / 10), fat_g: 0 };
    mealId = logMeal({
      date: row.date,
      slot: slotForTime(new Date(row.logged_at)),
      title: row.name,
      source: 'manual',
      items: [{ name: row.name, amount: row.volume_ml > 0 ? `${row.volume_ml} ml` : '1', calories: row.calories, ...macros }],
    });
  }
  save('drink_logs', { ...row, meal_entry_id: mealId });
}

export function addDrink(input: DrinkInput) {
  saveDrink(drinkRow(input), { toFoodLog: input.toFoodLog, macros: input.macros });
}

/** Delete a drink and the meal created for its calories (pass the cached items so totals update at once). */
export function deleteDrink(row: DrinkLogRow, items: readonly MealEntryItemRow[] = []) {
  remove('drink_logs', row.id);
  if (row.meal_entry_id) {
    remove('meal_entry_items', items.filter((i) => i.meal_entry_id === row.meal_entry_id).map((i) => i.id));
    remove('meal_entries', row.meal_entry_id);
  }
}
