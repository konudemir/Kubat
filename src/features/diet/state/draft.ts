import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { today } from '@/lib/dates';
import { zustandStorage } from '@/lib/storage';
import type { MealItem, MealSlot } from '../types';
import { snapshot } from '../logic/ingredient';
import type { Scalable } from '../logic/scale';
import { t } from '@/lib/i18n';

/** Editable item: numbers kept as strings while typing. */
export type DraftItem = {
  key: string;
  name: string;
  amount: string;
  calories: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  fiber_g: string;
  sugar_g: string;
  /** Numbers at load / last hand edit: amount changes scale from these (no rounding drift). */
  base?: Scalable | null;
  /** Save to My ingredients when the meal is saved. */
  saveIngredient?: boolean;
};

/** An additional meal from a multi-meal AI answer (the first meal uses title/items/saveAsMeal). */
export type DraftMeal = { key: string; title: string; items: DraftItem[]; saveAsMeal: boolean };

/**
 * The meal being described / reviewed. PERSISTED so it survives switching
 * to ChatGPT/Claude and back (Android may kill the app meanwhile).
 */
type DraftState = {
  date: string;
  slot: MealSlot;
  description: string;
  pasted: string;
  title: string;
  note: string;
  items: DraftItem[];
  /** When editing an existing meal entry. */
  entryId: string | null;
  saveAsMeal: boolean;
  /** More meals from the same AI answer (logged together, each with its own "Save as regular meal"). */
  extraMeals: DraftMeal[];
  /** When the AI prompt was last copied (ms) — enables the clipboard check on return. */
  promptCopiedAt: number | null;
  set: (patch: Partial<Omit<DraftState, 'set' | 'reset' | 'loadItems' | 'loadMeals'>>) => void;
  loadItems: (items: MealItem[]) => void;
  /** Load parsed AI meals: the first becomes the main meal, the rest `extraMeals`. */
  loadMeals: (meals: { name: string | null; saveAsMeal: boolean; items: MealItem[] }[]) => void;
  reset: (date: string, slot: MealSlot) => void;
};

let k = 0;
const key = () => `d${Date.now()}_${k++}`;
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));

export function toDraftItem(i: MealItem): DraftItem {
  const d: DraftItem = {
    key: key(),
    name: i.name,
    amount: i.amount,
    calories: str(i.calories),
    protein_g: str(i.protein_g),
    carbs_g: str(i.carbs_g),
    fat_g: str(i.fat_g),
    fiber_g: str(i.fiber_g),
    sugar_g: str(i.sugar_g),
    saveIngredient: !!i.saveIngredient,
  };
  return { ...d, base: snapshot(d) };
}

export function emptyDraftItem(): DraftItem {
  return toDraftItem({ name: '', amount: '', calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
}

const num = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0;
};
const optNum = (s: string) => (s.trim() === '' ? null : num(s));

export function fromDraftItem(d: DraftItem): MealItem {
  return {
    name: d.name.trim() || t('Item'),
    amount: d.amount.trim(),
    calories: num(d.calories),
    protein_g: num(d.protein_g),
    carbs_g: num(d.carbs_g),
    fat_g: num(d.fat_g),
    fiber_g: optNum(d.fiber_g),
    sugar_g: optNum(d.sugar_g),
    ...(d.saveIngredient ? { saveIngredient: true } : {}),
  };
}

export const useMealDraft = create<DraftState>()(
  persist(
    (set) => ({
      date: '',
      slot: 'breakfast',
      description: '',
      pasted: '',
      title: '',
      note: '',
      items: [],
      entryId: null,
      saveAsMeal: false,
      extraMeals: [],
      promptCopiedAt: null,
      set: (patch) => set(patch),
      loadItems: (items) => set({ items: items.map(toDraftItem), extraMeals: [] }),
      loadMeals: (meals) =>
        set((s) => {
          if (!meals.length) return {};
          const [first, ...rest] = meals;
          return {
            items: first.items.map(toDraftItem),
            title: first.name ?? s.title,
            saveAsMeal: first.saveAsMeal,
            extraMeals: rest.map((m, i) => ({ key: key(), title: m.name ?? t('Meal {n}', { n: i + 2 }), items: m.items.map(toDraftItem), saveAsMeal: m.saveAsMeal })),
          };
        }),
      // An empty date (e.g. after sign-out cleared the draft) falls back to today.
      reset: (date, slot) =>
        set({ date: date || today(), slot, description: '', pasted: '', title: '', note: '', items: [], entryId: null, saveAsMeal: false, extraMeals: [], promptCopiedAt: null }),
    }),
    { name: 'kubat-meal-draft', storage: zustandStorage },
  ),
);

/** Start a new meal from existing items ("log again with changes", adjusting a saved meal before logging). */
export function startDraftFrom(date: string, slot: MealSlot, title: string, items: MealItem[]) {
  const d = useMealDraft.getState();
  d.reset(date, slot);
  d.set({ title });
  d.loadItems(items);
}
