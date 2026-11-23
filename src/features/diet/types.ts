import type { Micros } from './logic/micros';
import { t, tk } from '@/lib/i18n';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: tk('Breakfast'),
  lunch: tk('Lunch'),
  dinner: tk('Dinner'),
  snacks: tk('Snacks'),
};

/** Translated meal name ("Breakfast" / "Kahvaltı"). */
export const slotLabel = (slot: MealSlot): string => t(SLOT_LABEL[slot]);

/** Macro numbers. Always grams / kcal. fiber & sugar optional. */
export type Macros = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g?: number | null;
  sugar_g?: number | null;
};

export type MealItem = Macros & {
  name: string;
  amount: string;
  /** AI-estimated vitamins & minerals (logic/micros.ts); null/undefined when unknown. */
  micros?: Micros | null;
};

/** Default slot for the current time of day. */
export function slotForTime(d: Date = new Date()): MealSlot {
  const h = d.getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snacks';
}
