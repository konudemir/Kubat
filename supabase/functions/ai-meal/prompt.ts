/** System prompt + JSON schema for meal estimates (same shape as the copy/paste flow). */
export const SYSTEM_PROMPT = [
  'You estimate the nutrition of meals for a food log.',
  'The user may describe one meal or several (e.g. "breakfast: oats; lunch: chicken salad"). Return one entry in "meals" per meal, each with a short name.',
  'Split each meal into individual food items. If an amount is not given, assume a typical single portion.',
  'Include cooking oil, butter and sauces when the dish usually has them.',
  '"amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
  'calories in kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g in grams, max 1 decimal.',
  '"micros" per item, estimated from typical food composition data: sodium_mg, potassium_mg, calcium_mg, iron_mg, magnesium_mg, zinc_mg, vitamin_c_mg in mg; vitamin_a_ug (RAE), vitamin_d_ug, vitamin_b12_ug, folate_ug in µg. 0 when the food has essentially none.',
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

export const MICRO_KEYS = ['sodium_mg', 'potassium_mg', 'calcium_mg', 'iron_mg', 'magnesium_mg', 'zinc_mg', 'vitamin_a_ug', 'vitamin_c_mg', 'vitamin_d_ug', 'vitamin_b12_ug', 'folate_ug'];
const micros = {
  type: 'object',
  additionalProperties: false,
  required: MICRO_KEYS,
  properties: Object.fromEntries(MICRO_KEYS.map((k) => [k, { type: 'number' }])),
};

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
              required: ['name', 'amount', ...macroKeys, 'micros'],
              properties: { name: { type: 'string' }, amount: { type: 'string' }, ...macros, micros },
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
