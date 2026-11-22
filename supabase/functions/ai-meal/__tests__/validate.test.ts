import { userMessage } from '../prompt';
import { MAX_ITEMS, MAX_MEALS, validateInput, validateMeal } from '../validate';
import { parseMealJson } from '../../../../src/features/diet/logic/parse';

const item = (o: Record<string, unknown> = {}) => ({ name: 'Rice', amount: '150 g', calories: 195, protein_g: 4, carbs_g: 42, fat_g: 0.4, fiber_g: 0.6, sugar_g: 0, ...o });

describe('ai-meal input', () => {
  it('accepts only the meal text, trimmed, without control characters', () => {
    expect(validateInput({ description: '  2 eggs\u0007 ', slot: 'lunch', user_id: 'x' })).toEqual({ ok: true, description: '2 eggs' });
  });
  it('rejects missing, empty and too long descriptions', () => {
    expect(validateInput(null).ok).toBe(false);
    expect(validateInput({ description: 5 }).ok).toBe(false);
    expect(validateInput({ description: '   ' }).ok).toBe(false);
    expect(validateInput({ description: 'a'.repeat(1001) }).ok).toBe(false);
  });
  it('sends nothing but the meal text to the model', () => {
    expect(userMessage('2 eggs')).toBe('Meal: 2 eggs');
  });
});

describe('ai-meal output validation', () => {
  it('accepts a valid answer and recomputes the total', () => {
    const meal = validateMeal(JSON.stringify({ items: [item(), item({ name: 'Egg', calories: 70.04 })], total: { calories: 1 } }));
    expect(meal?.items).toHaveLength(2);
    expect(meal?.total.calories).toBe(265);
    expect(meal?.items[1].calories).toBe(70);
  });
  it('accepts an empty item list (not food)', () => {
    expect(validateMeal('{"items":[],"total":{}}')?.items).toEqual([]);
  });
  it('rejects non-JSON, wrong types, negative or absurd numbers, and too many items', () => {
    expect(validateMeal('not json')).toBeNull();
    expect(validateMeal('[]')).toBeNull();
    expect(validateMeal(JSON.stringify({ items: [item({ calories: '200' })] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ items: [item({ protein_g: -1 })] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ items: [item({ calories: 1e9 })] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ items: [item({ name: '' })] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ items: [item({ name: 'x'.repeat(500) })] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ items: Array.from({ length: MAX_ITEMS + 1 }, () => item()) }))).toBeNull();
  });
});

describe('ai-meal meals shape', () => {
  it('validates every meal and flattens items + total', () => {
    const meal = validateMeal(JSON.stringify({ meals: [{ name: 'Breakfast', saveAsMeal: false, items: [item()] }, { name: 'Lunch', saveAsMeal: true, items: [item(), item()] }] }));
    expect(meal?.meals.map((m) => [m.name, m.saveAsMeal, m.items.length])).toEqual([
      ['Breakfast', false, 1],
      ['Lunch', true, 2],
    ]);
    expect(meal?.items).toHaveLength(3);
    expect(meal?.total.calories).toBe(585);
  });
  it('drops empty meals (not food) and rejects bad ones', () => {
    expect(validateMeal('{"meals":[]}')?.meals).toEqual([]);
    expect(validateMeal(JSON.stringify({ meals: [{ name: 'x', saveAsMeal: false, items: [item({ calories: -5 })] }] }))).toBeNull();
    expect(validateMeal(JSON.stringify({ meals: Array.from({ length: MAX_MEALS + 1 }, () => ({ name: 'x', saveAsMeal: false, items: [item()] })) }))).toBeNull();
    expect(validateMeal(JSON.stringify({ meals: Array.from({ length: 3 }, () => ({ name: 'x', saveAsMeal: false, items: Array.from({ length: 15 }, () => item()) })) }))).toBeNull();
  });
  it('the app parser reads the function output as separate meals', () => {
    const out = validateMeal(JSON.stringify({ meals: [{ name: 'A', saveAsMeal: false, items: [item()] }, { name: 'B', saveAsMeal: false, items: [item()] }] }));
    const r = parseMealJson(JSON.stringify(out));
    expect(r.ok && r.meals.map((m) => m.name)).toEqual(['A', 'B']);
  });
});

describe('ai-meal micros', () => {
  it('keeps plausible micros and drops junk', () => {
    const meal = validateMeal(JSON.stringify({ meals: [{ name: 'A', saveAsMeal: false, items: [item({ micros: { sodium_mg: 400, iron_mg: 5000, bogus: 1, vitamin_c_mg: -2 } })] }] }));
    expect(meal?.meals[0].items[0].micros).toEqual({ sodium_mg: 400 });
  });
  it('items without micros still validate', () => {
    expect(validateMeal(JSON.stringify({ meals: [{ name: 'A', saveAsMeal: false, items: [item()] }] }))?.items[0].micros).toBeUndefined();
  });
});
