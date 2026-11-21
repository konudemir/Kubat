/** System prompt + JSON schema for meal estimates (same shape as the copy/paste flow). */
export const SYSTEM_PROMPT = [
  'You estimate the nutrition of meals for a food log.',
  'Split the meal into individual food items. If an amount is not given, assume a typical single portion.',
  '"amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
  'calories in kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g in grams, max 1 decimal.',
  '"total" is the sum of all items.',
  'If the text is not food, return an empty items list.',
].join('\n');

const macros = {
  calories: { type: 'number' },
  protein_g: { type: 'number' },
  carbs_g: { type: 'number' },
  fat_g: { type: 'number' },
  fiber_g: { type: 'number' },
  sugar_g: { type: 'number' },
};
const macroKeys = Object.keys(macros);

export const MEAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'total'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'amount', ...macroKeys],
        properties: { name: { type: 'string' }, amount: { type: 'string' }, ...macros },
      },
    },
    total: { type: 'object', additionalProperties: false, required: macroKeys, properties: macros },
  },
};

/** The ONLY user content sent to Anthropic: the meal text itself (no slot, name, id or body data). */
export function userMessage(description: string): string {
  return `Meal: ${description}`;
}
