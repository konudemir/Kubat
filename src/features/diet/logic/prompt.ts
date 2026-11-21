import { SLOT_LABEL, type MealSlot } from '../types';

/** The exact JSON shape we ask the AI for (the parser also accepts variants). */
export const MEAL_JSON_SHAPE =
  '{"items":[{"name":"","amount":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0}],"total":{"calories":0,"protein_g":0,"carbs_g":0,"fat_g":0}}';

/** First line of every prompt — lets the clipboard check recognise our own prompt. */
export const PROMPT_MARKER = 'Estimate the nutrition of this meal.';

/**
 * Build a copy-ready prompt for any AI chat (ChatGPT, Claude, ...) that asks
 * for a strict JSON answer describing the meal's nutrition.
 */
export function buildMealPrompt(description: string, slot?: MealSlot): string {
  const meal = description.trim() || `a typical ${slot ? SLOT_LABEL[slot].toLowerCase() : 'meal'}`;
  return [
    PROMPT_MARKER,
    '',
    `Meal${slot ? ` (${SLOT_LABEL[slot].toLowerCase()})` : ''}: ${meal}`,
    '',
    'Rules:',
    '- Split it into individual food items. If an amount is not given, assume a typical single portion.',
    '- "amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
    '- calories in kcal; protein_g, carbs_g, fat_g in grams. Plain numbers only (no units), max 1 decimal.',
    '- Optionally add "fiber_g" and "sugar_g" (grams) to each item and to total.',
    '- "total" is the sum of all items.',
    '- Reply with ONLY the JSON object — no markdown, no code fences, no explanation.',
    '',
    'Exact JSON shape:',
    MEAL_JSON_SHAPE,
  ].join('\n');
}
