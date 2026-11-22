/**
 * The copy-ready AI prompt. It holds ONLY the instructions (JSON format +
 * estimation rules) — the user describes the food in the AI chat itself.
 * The AI estimates, asks which meals to keep as regular (saved) meals, then
 * answers with the final JSON including "saveAsMeal" per meal.
 */

/** The exact JSON shape we ask the AI for (the parser also accepts variants). */
export const MEAL_JSON_SHAPE =
  '{"meals":[{"name":"","saveAsMeal":false,"items":[{"name":"","amount":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"fiber_g":0,"sugar_g":0,"micros":{"sodium_mg":0,"potassium_mg":0,"calcium_mg":0,"iron_mg":0,"magnesium_mg":0,"zinc_mg":0,"vitamin_a_ug":0,"vitamin_c_mg":0,"vitamin_d_ug":0,"vitamin_b12_ug":0,"folate_ug":0}}]}]}';

/** First line of every prompt — lets the clipboard check recognise our own prompt. */
export const PROMPT_MARKER = 'Kubat food log: estimate the nutrition of what I ate.';

/** Build the prompt for any AI chat (ChatGPT, Claude, Gemini, ...). */
export function buildMealPrompt(): string {
  return [
    PROMPT_MARKER,
    '',
    'I will describe one or more meals in this chat. If I have not described anything yet, reply only: "What did you eat? Describe your meal(s), with amounts if you know them."',
    '',
    'Estimation rules:',
    '- Split each meal into individual food items. If an amount is not given, assume a typical single portion.',
    '- Include cooking oil, butter and sauces when the dish usually has them.',
    '- "amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
    '- calories in kcal; protein_g, carbs_g, fat_g in grams. Plain numbers only (no units), max 1 decimal.',
    '- Also give "fiber_g" and "sugar_g" (grams) for each item.',
    '- For each item estimate "micros" from typical food composition data: sodium_mg, potassium_mg, calcium_mg, iron_mg, magnesium_mg, zinc_mg (mg), vitamin_a_ug (µg RAE), vitamin_c_mg (mg), vitamin_d_ug, vitamin_b12_ug, folate_ug (µg). Use 0 when the food has essentially none.',
    '- Give every meal a short name, e.g. "Chicken rice bowl".',
    '',
    'Steps:',
    '1. Estimate, then show a short summary: each meal with its total kcal.',
    '2. Ask me which meals I want to save as regular meals (ones I eat often) and which are one-time. Wait for my answer.',
    '3. Then reply with ONLY the final JSON object, with "saveAsMeal": true for meals to save and false for one-time meals. No markdown, no code fences, no other text.',
    '',
    'Exact JSON shape:',
    MEAL_JSON_SHAPE,
  ].join('\n');
}
