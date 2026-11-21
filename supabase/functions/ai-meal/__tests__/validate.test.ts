import { userMessage } from '../prompt';
import { MAX_ITEMS, validateInput, validateMeal } from '../validate';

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
