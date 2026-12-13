/** System prompt + JSON schema for meal estimates (same shape as the copy/paste flow). */
export const SYSTEM_PROMPT = [
  'You estimate the nutrition of meals for a food log.',
  'The user may describe one meal or several (e.g. "breakfast: oats; lunch: chicken salad"). Return one entry in "meals" per meal, each with a short name.',
  'Split each meal into its ingredients, not whole dishes (toast = bread, cheese, butter; a home-cooked dish = its main ingredients plus the oil), so the user can adjust each amount. A packaged or restaurant item can stay one item. If an amount is not given, assume a typical single portion.',
  'Include cooking oil, butter and sauces when the dish usually has them.',
  '"amount" always starts with a number and a unit: "150 g", "2 slices (40 g)", "1 tbsp (14 g)", "1 cup (240 ml)". For pieces, slices, spoons and cups add the weight in grams (ml for drinks) in brackets.',
  'calories in kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g in grams, max 1 decimal.',
  'Creatine: only when the text mentions it, add it as its own item named "Creatine" (Turkish text: "Kreatin") with the grams as the amount (e.g. "5 g") and 0 for every number. Never add it otherwise.',
  '"saveAsMeal" is always false (the user decides in the app which meals to save).',
  'If the text is not food, return an empty meals list.',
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
  required: ['meals'],
  properties: {
    meals: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'saveAsMeal', 'items'],
        properties: {
          name: { type: 'string' },
          saveAsMeal: { type: 'boolean' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['name', 'amount', ...macroKeys],
              properties: { name: { type: 'string' }, amount: { type: 'string' }, ...macros },
            },
          },
        },
      },
    },
  },
};

/** The ONLY user content sent to Anthropic: the meal text itself (no slot, name, id or body data). */
export function userMessage(description: string): string {
  return `Meal: ${description}`;
}
