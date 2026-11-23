import { fetchAll, unwrap, useRows } from '@/lib/db';
import type { FoodRow, MealEntryItemRow, MealEntryRow, SavedMealItemRow, SavedMealRow, WaterLogRow, WeighInRow } from '@/lib/db-types';
import { addDays, today } from '@/lib/dates';
import { supabase } from '@/lib/supabase';

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
const byLogged = (a: MealEntryRow, b: MealEntryRow) => a.logged_at.localeCompare(b.logged_at);

/** Meal entries in [start, end] (inclusive day strings). */
export function useEntries(start: string, end: string = start) {
  return useRows({
    table: 'meal_entries',
    key: ['range', start, end],
    fetch: () => fetchAll<MealEntryRow>((f, tv) => supabase.from('meal_entries').select('*').gte('date', start).lte('date', end).order('logged_at').range(f, tv)),
    match: (r) => r.date >= start && r.date <= end,
    sort: byLogged,
  });
}

/** Meal entry items in [start, end] (items carry a denormalized date). */
export function useEntryItems(start: string, end: string = start) {
  return useRows({
    table: 'meal_entry_items',
    key: ['range', start, end],
    fetch: () => fetchAll<MealEntryItemRow>((f, tv) => supabase.from('meal_entry_items').select('*').gte('date', start).lte('date', end).order('position').range(f, tv)),
    match: (r) => r.date >= start && r.date <= end,
    sort: byPosition,
  });
}

/** Starred entries (all time). */
export function useFavoriteEntries() {
  return useRows({
    table: 'meal_entries',
    key: ['favorites'],
    fetch: async () => unwrap(await supabase.from('meal_entries').select('*').eq('is_favorite', true).order('logged_at', { ascending: false }).limit(200)),
    match: (r) => r.is_favorite,
    sort: (a, b) => b.logged_at.localeCompare(a.logged_at),
  });
}

/** Items for a specific set of entry ids. */
export function useItemsForEntries(ids: string[]) {
  const set = new Set(ids);
  const key = [...ids].sort().join(',');
  return useRows({
    table: 'meal_entry_items',
    key: ['entries', key],
    enabled: ids.length > 0,
    fetch: async () => unwrap(await supabase.from('meal_entry_items').select('*').in('meal_entry_id', ids)),
    match: (r) => set.has(r.meal_entry_id),
    sort: byPosition,
  });
}

/** Recent window for the "Recent" quick-add list. */
export function recentRange(): [string, string] {
  const tv = today();
  return [addDays(tv, -21), tv];
}

export function useFoods() {
  return useRows({
    table: 'foods',
    key: ['all'],
    fetch: () => fetchAll<FoodRow>((f, tv) => supabase.from('foods').select('*').order('name').range(f, tv)),
    match: () => true,
    sort: (a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name),
  });
}

export function useSavedMeals() {
  return useRows({
    table: 'saved_meals',
    key: ['all'],
    fetch: () => fetchAll<SavedMealRow>((f, tv) => supabase.from('saved_meals').select('*').order('name').range(f, tv)),
    match: () => true,
    sort: (a, b) => Number(b.is_favorite) - Number(a.is_favorite) || (b.last_used_at ?? '').localeCompare(a.last_used_at ?? '') || a.name.localeCompare(b.name),
  });
}

export function useSavedMealItems() {
  return useRows({
    table: 'saved_meal_items',
    key: ['all'],
    fetch: () => fetchAll<SavedMealItemRow>((f, tv) => supabase.from('saved_meal_items').select('*').order('position').range(f, tv)),
    match: () => true,
    sort: byPosition,
  });
}

export function useWater(start: string, end: string = start) {
  return useRows({
    table: 'water_logs',
    key: ['range', start, end],
    fetch: () => fetchAll<WaterLogRow>((f, tv) => supabase.from('water_logs').select('*').gte('date', start).lte('date', end).order('logged_at').range(f, tv)),
    match: (r) => r.date >= start && r.date <= end,
    sort: (a, b) => a.logged_at.localeCompare(b.logged_at),
  });
}

export function useWeighIns() {
  return useRows({
    table: 'weigh_ins',
    key: ['all'],
    fetch: () => fetchAll<WeighInRow>((f, tv) => supabase.from('weigh_ins').select('*').order('date').range(f, tv)),
    match: () => true,
    sort: (a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at),
  });
}
