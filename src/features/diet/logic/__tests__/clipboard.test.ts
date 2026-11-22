import { clipboardMealAnswer, MAX_CLIPBOARD_CHARS } from '../clipboard';
import { buildMealPrompt, MEAL_JSON_SHAPE } from '../prompt';

const ANSWER = JSON.stringify({
  items: [
    { name: 'Scrambled eggs', amount: '2 eggs', calories: 180, protein_g: 12, carbs_g: 1, fat_g: 14 },
    { name: 'Sourdough', amount: '2 slices', calories: 230, protein_g: 8, carbs_g: 44, fat_g: 2 },
  ],
  total: { calories: 410, protein_g: 20, carbs_g: 45, fat_g: 16 },
});

describe('clipboardMealAnswer', () => {
  it('accepts a valid AI answer', () => {
    const r = clipboardMealAnswer(ANSWER);
    expect(r).not.toBeNull();
    expect(r!.items).toHaveLength(2);
    expect(r!.total.calories).toBe(410);
  });

  it('accepts an answer wrapped in prose and code fences', () => {
    const r = clipboardMealAnswer(`Sure! Here it is:\n\`\`\`json\n${ANSWER}\n\`\`\`\nEnjoy.`);
    expect(r?.items[0].name).toBe('Scrambled eggs');
  });

  it('ignores empty or whitespace text', () => {
    expect(clipboardMealAnswer('')).toBeNull();
    expect(clipboardMealAnswer('   \n')).toBeNull();
    expect(clipboardMealAnswer(null)).toBeNull();
    expect(clipboardMealAnswer(undefined)).toBeNull();
  });

  it('ignores our own copied prompt (it contains the JSON shape)', () => {
    const prompt = buildMealPrompt();
    expect(clipboardMealAnswer(prompt)).toBeNull();
    expect(clipboardMealAnswer(prompt, prompt)).toBeNull();
  });

  it('ignores the bare JSON template with zero calories', () => {
    expect(clipboardMealAnswer(MEAL_JSON_SHAPE)).toBeNull();
  });

  it('ignores plain text and unrelated JSON', () => {
    expect(clipboardMealAnswer('see you at 7')).toBeNull();
    expect(clipboardMealAnswer('{"hello":"world"}')).toBeNull();
    expect(clipboardMealAnswer('[1,2,3]')).toBeNull();
  });

  it('ignores text equal to the last prompt even without the marker', () => {
    const custom = '{"items":[{"name":"x","calories":100}]}';
    expect(clipboardMealAnswer(custom, custom)).toBeNull();
    expect(clipboardMealAnswer(custom, 'something else')).not.toBeNull();
  });

  it('accepts the multi-meal answer with saveAsMeal', () => {
    const r = clipboardMealAnswer('{"meals":[{"name":"Oats","saveAsMeal":true,"items":[{"name":"Oats","amount":"60 g","calories":230,"protein_g":8,"carbs_g":40,"fat_g":4}]}]}');
    expect(r?.items).toHaveLength(1);
  });

  it('ignores huge clipboard contents', () => {
    const huge = ANSWER + ' '.repeat(10) + 'x'.repeat(MAX_CLIPBOARD_CHARS);
    expect(clipboardMealAnswer(huge)).toBeNull();
  });
});
