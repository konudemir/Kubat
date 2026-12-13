/** Diet writes. All go through the offline queue (src/lib/db.ts). */
import { remove, save } from '@/lib/db';
import type { FoodRow, MealEntryItemRow, MealEntryRow, SavedMealItemRow, SavedMealRow, WeighInRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { ingredientsToSave, usedIngredients } from '../logic/ingredients';
import { scaleAmount, scaleMacros } from '../logic/totals';
import { useJustLogged } from '../state/justLogged';
import type { MealItem, MealSlot } from '../types';
import { t } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { toast } from '@/lib/toast';
import { useSettings } from '@/lib/settings';
import { setCreatineTaken } from '@/features/creatine/api';
import { creatineInItems } from '@/features/creatine/logic';

const now = () => new Date().toISOString();
const uid = () => currentUserId() ?? '';

/** A meal with a creatine item also marks creatine as taken that day (Diet card, calendar, charts). */
function logCreatineFrom(date: string, items: readonly MealItem[]) {
  const found = creatineInItems(items);
  if (!found) return;
  setCreatineTaken(date, true, found.dose ?? useSettings.getState().creatine.doseG);
}

function itemRow(entryId: string, date: string, item: MealItem, position: number, id = newId()): MealEntryItemRow {
  return {
    id,
    user_id: uid(),
    meal_entry_id: entryId,
    date,
    name: item.name.trim() || t('Item'),
    amount: item.amount ?? '',
    calories: item.calories,
    protein_g: item.protein_g,
    carbs_g: item.carbs_g,
    fat_g: item.fat_g,
    fiber_g: item.fiber_g ?? null,
    sugar_g: item.sugar_g ?? null,
    position,
    created_at: now(),
    updated_at: now(),
  };
}

export function toMealItem(r: Pick<MealEntryItemRow, 'name' | 'amount' | 'calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'fiber_g' | 'sugar_g'>): MealItem {
  return {
    name: r.name,
    amount: r.amount,
    calories: Number(r.calories),
    protein_g: Number(r.protein_g),
    carbs_g: Number(r.carbs_g),
    fat_g: Number(r.fat_g),
    fiber_g: r.fiber_g === null ? null : Number(r.fiber_g),
    sugar_g: r.sugar_g === null ? null : Number(r.sugar_g),
  };
}

export type LogMealInput = {
  date: string;
  slot: MealSlot;
  title: string;
  items: MealItem[];
  source: MealEntryRow['source'];
  note?: string | null;
};

/** Create a meal entry with its items. Returns the entry id. */
export function logMeal(input: LogMealInput): string {
  const id = newId();
  const title = input.title.trim() || input.items.map((i) => i.name).slice(0, 3).join(', ') || t('Meal');
  const entry: MealEntryRow = {
    id,
    user_id: uid(),
    date: input.date,
    slot: input.slot,
    title,
    note: input.note?.trim() || null,
    source: input.source,
    is_favorite: false,
    logged_at: now(),
    created_at: now(),
    updated_at: now(),
  };
  save('meal_entries', entry);
  save('meal_entry_items', input.items.map((it, i) => itemRow(id, input.date, it, i)));
  logCreatineFrom(input.date, input.items);
  useJustLogged.getState().set(id);
  return id;
}

/** Undo a delete: re-save the entry and its items exactly as they were. */
export function restoreMeal(entry: MealEntryRow, items: MealEntryItemRow[]) {
  save('meal_entries', entry);
  save('meal_entry_items', items.filter((i) => i.meal_entry_id === entry.id));
}

/** Replace an entry's fields + items (deletes items that were removed). */
export function updateMeal(entry: MealEntryRow, patch: Partial<Pick<MealEntryRow, 'title' | 'note' | 'slot' | 'date' | 'is_favorite'>>, items: MealItem[], oldItems: MealEntryItemRow[]) {
  const next: MealEntryRow = { ...entry, ...patch };
  save('meal_entries', next);
  remove('meal_entry_items', oldItems.map((i) => i.id));
  save('meal_entry_items', items.map((it, i) => itemRow(entry.id, next.date, it, i)));
  logCreatineFrom(next.date, items);
}

export function setEntryFavorite(entry: MealEntryRow, fav: boolean) {
  save('meal_entries', { ...entry, is_favorite: fav });
}

/** Delete entry and (explicitly) its items so local totals update instantly. */
export function deleteMeal(entry: MealEntryRow, items: MealEntryItemRow[]) {
  remove('meal_entry_items', items.filter((i) => i.meal_entry_id === entry.id).map((i) => i.id));
  remove('meal_entries', entry.id);
}

/** Swipe-to-delete (Diet + Today): delete the meal now, with an Undo toast that puts it back. */
export function deleteMealWithUndo(entry: MealEntryRow, items: MealEntryItemRow[]) {
  const mine = items.filter((i) => i.meal_entry_id === entry.id);
  deleteMeal(entry, items);
  toast.info(t('Deleted {name}', { name: entry.title || t('meal') }), { label: t('Undo'), onPress: () => restoreMeal(entry, mine) });
}

/** Copy one entry to another date/slot. */
export function copyMeal(entry: MealEntryRow, items: MealEntryItemRow[], date: string, slot: MealSlot = entry.slot as MealSlot) {
  return logMeal({
    date,
    slot,
    title: entry.title,
    note: entry.note,
    source: 'copy',
    items: items.filter((i) => i.meal_entry_id === entry.id).map(toMealItem),
  });
}

/** Copy every entry of a day to another date ("same as yesterday"). Returns count. */
export function copyDay(entries: MealEntryRow[], items: MealEntryItemRow[], toDate: string): number {
  for (const e of entries) copyMeal(e, items, toDate);
  return entries.length;
}

// ---- water ----------------------------------------------------------------
export function addWater(date: string, amountMl: number) {
  save('water_logs', { id: newId(), user_id: uid(), date, amount_ml: Math.round(amountMl), logged_at: now(), created_at: now(), updated_at: now() });
}
export function deleteWater(id: string) {
  remove('water_logs', id);
}

// ---- weigh-ins --------------------------------------------------------------
/** One weigh-in per date: updates the existing row for that date if present. */
export function logWeight(date: string, weightKg: number, existing: WeighInRow[], note?: string) {
  const same = existing.find((w) => w.date === date);
  const row: WeighInRow = same
    ? { ...same, weight_kg: Math.round(weightKg * 100) / 100, note: note ?? same.note }
    : { id: newId(), user_id: uid(), date, weight_kg: Math.round(weightKg * 100) / 100, note: note ?? null, created_at: now(), updated_at: now() };
  save('weigh_ins', row);
}
export function deleteWeight(id: string) {
  remove('weigh_ins', id);
}

// ---- foods --------------------------------------------------------------------
export function saveFood(food: Partial<FoodRow> & Pick<FoodRow, 'name'>): string {
  const id = food.id ?? newId();
  save('foods', {
    id,
    user_id: uid(),
    name: food.name.trim(),
    serving: food.serving?.trim() || t('1 serving'),
    calories: food.calories ?? 0,
    protein_g: food.protein_g ?? 0,
    carbs_g: food.carbs_g ?? 0,
    fat_g: food.fat_g ?? 0,
    fiber_g: food.fiber_g ?? null,
    sugar_g: food.sugar_g ?? null,
    is_favorite: food.is_favorite ?? false,
    last_used_at: food.last_used_at ?? null,
    created_at: food.created_at ?? now(),
    updated_at: now(),
  });
  return id;
}
export function deleteFood(id: string) {
  remove('foods', id);
}
export function logFood(food: FoodRow, servings: number, date: string, slot: MealSlot) {
  const item = scaleMacros(toMealItem({ ...food, amount: food.serving }), servings);
  item.amount = scaleAmount(food.serving, servings);
  logMeal({ date, slot, title: food.name, items: [item], source: 'food' });
  save('foods', { ...food, last_used_at: now() });
}

// ---- saved meals ----------------------------------------------------------------
export function saveSavedMeal(meal: Partial<SavedMealRow> & Pick<SavedMealRow, 'name'>, items: MealItem[], oldItems: SavedMealItemRow[] = []): string {
  const id = meal.id ?? newId();
  save('saved_meals', {
    id,
    user_id: uid(),
    name: meal.name.trim() || t('Saved meal'),
    notes: meal.notes ?? null,
    is_favorite: meal.is_favorite ?? false,
    last_used_at: meal.last_used_at ?? null,
    created_at: meal.created_at ?? now(),
    updated_at: now(),
  });
  remove('saved_meal_items', oldItems.filter((i) => i.saved_meal_id === id).map((i) => i.id));
  save(
    'saved_meal_items',
    items.map((it, i) => ({
      id: newId(),
      user_id: uid(),
      saved_meal_id: id,
      name: it.name.trim() || t('Item'),
      amount: it.amount ?? '',
      calories: it.calories,
      protein_g: it.protein_g,
      carbs_g: it.carbs_g,
      fat_g: it.fat_g,
      fiber_g: it.fiber_g ?? null,
      sugar_g: it.sugar_g ?? null,
      position: i,
      created_at: now(),
      updated_at: now(),
    })),
  );
  return id;
}
export function deleteSavedMeal(meal: SavedMealRow, items: SavedMealItemRow[]) {
  remove('saved_meal_items', items.filter((i) => i.saved_meal_id === meal.id).map((i) => i.id));
  remove('saved_meals', meal.id);
}
export function setSavedMealFavorite(meal: SavedMealRow, fav: boolean) {
  save('saved_meals', { ...meal, is_favorite: fav });
}
export function logSavedMeal(meal: SavedMealRow, items: SavedMealItemRow[], multiplier: number, date: string, slot: MealSlot) {
  const list = items
    .filter((i) => i.saved_meal_id === meal.id)
    .map((i) => {
      const scaled = scaleMacros(toMealItem(i), multiplier);
      return { ...scaled, amount: scaleAmount(i.amount, multiplier) };
    });
  logMeal({ date, slot, title: multiplier === 1 ? meal.name : `${meal.name} (${trimNumber(multiplier, 2)}×)`, items: list, source: 'saved_meal' });
  save('saved_meals', { ...meal, last_used_at: now() });
}

// ---- my ingredients ---------------------------------------------------------------
/**
 * After a meal is saved: items ticked "Save ingredient" become My ingredients
 * (values for the amount logged), and saved ingredients that were used get a fresh
 * `last_used_at`. Returns how many were added.
 */
export function saveMealIngredients(items: MealItem[], foods: FoodRow[]): number {
  const fresh = ingredientsToSave(items, foods);
  for (const i of fresh) saveFood({ ...i, serving: i.amount, fiber_g: i.fiber_g ?? null, sugar_g: i.sugar_g ?? null, last_used_at: now() });
  for (const f of usedIngredients(items, foods)) save('foods', { ...f, last_used_at: now() });
  return fresh.length;
}
