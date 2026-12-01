import { buildMealPrompt, ingredientLines, MEAL_JSON_SHAPE } from '../prompt';
import { findSaved, foodToItem, ingredientKey, ingredientsToSave, matchesIngredient, usedIngredients } from '../ingredients';
import { parseMealJson } from '../parse';

const food = (name: string, extra: Partial<{ is_favorite: boolean; last_used_at: string | null }> = {}) => ({
  id: name,
  name,
  serving: '1 slice (20 g)',
  calories: 70,
  protein_g: 4,
  carbs_g: 0.5,
  fat_g: 5.8,
  fiber_g: null,
  sugar_g: null,
  is_favorite: false,
  last_used_at: null,
  ...extra,
});

describe('My ingredients matching', () => {
  it('folds case, spaces and Turkish letters', () => {
    expect(ingredientKey('  PINAR   Dilim Peynir ')).toBe('pinar dilim peynir');
    expect(ingredientKey('Pınar dilim peynir')).toBe('pinar dilim peynir');
    expect(ingredientKey('İçim Süt')).toBe('icim sut');
    expect(matchesIngredient('Pınar Cheddar slice', 'pinar ched')).toBe(true);
    expect(matchesIngredient('Pınar Cheddar slice', 'gouda')).toBe(false);
    expect(matchesIngredient('anything', '')).toBe(true);
  });
  it('finds a saved ingredient by name', () => {
    const foods = [food('Pınar Cheddar slice')];
    expect(findSaved(foods, 'pinar cheddar SLICE')?.id).toBe('Pınar Cheddar slice');
    expect(findSaved(foods, '')).toBeUndefined();
  });
  it('turns a saved ingredient into an item', () => {
    expect(foodToItem(food('Cheese'))).toEqual({ name: 'Cheese', amount: '1 slice (20 g)', calories: 70, protein_g: 4, carbs_g: 0.5, fat_g: 5.8, fiber_g: null, sugar_g: null });
  });
  it('saves only ticked, new, named items once', () => {
    const items = [
      { name: 'Cheese', amount: '1 slice', calories: 70, protein_g: 4, carbs_g: 0, fat_g: 6, saveIngredient: true },
      { name: 'New bread', amount: '1 slice', calories: 80, protein_g: 3, carbs_g: 15, fat_g: 1, saveIngredient: true },
      { name: 'new  BREAD', amount: '2 slices', calories: 160, protein_g: 6, carbs_g: 30, fat_g: 2, saveIngredient: true },
      { name: 'Butter', amount: '1 tsp', calories: 35, protein_g: 0, carbs_g: 0, fat_g: 4 },
      { name: ' ', amount: '', calories: 10, protein_g: 0, carbs_g: 0, fat_g: 0, saveIngredient: true },
    ];
    const foods = [food('cheese')];
    expect(ingredientsToSave(items, foods).map((i) => i.name)).toEqual(['New bread']);
    expect(usedIngredients(items, foods).map((f) => f.name)).toEqual(['cheese']);
  });
});

describe('AI prompt with My ingredients', () => {
  it('lists favorites and recently used first, within the size limit', () => {
    const lines = ingredientLines([food('B old', { last_used_at: '2026-01-01' }), food('C new', { last_used_at: '2026-11-30' }), food('A fav', { is_favorite: true })]);
    expect(lines).toEqual([
      '- A fav | 1 slice (20 g) | 70 kcal, P 4, C 0.5, F 5.8',
      '- C new | 1 slice (20 g) | 70 kcal, P 4, C 0.5, F 5.8',
      '- B old | 1 slice (20 g) | 70 kcal, P 4, C 0.5, F 5.8',
    ]);
    const many = Array.from({ length: 200 }, (_, i) => food(`Ingredient number ${i}`));
    expect(ingredientLines(many).join('\n').length).toBeLessThanOrEqual(2400);
    expect(ingredientLines([food('Bad | name\nhere')])[0]).toMatch(/^- Bad name here \|/);
  });
  it('adds the list and the rules only when there are ingredients', () => {
    const plain = buildMealPrompt('en');
    expect(plain).not.toContain('My saved ingredients');
    const p = buildMealPrompt('en', [food('Pınar Cheddar slice')]);
    expect(p).toContain('My saved ingredients');
    expect(p).toContain('- Pınar Cheddar slice | 1 slice (20 g)');
    expect(p).toContain('only when I mention it');
    expect(p).toContain(MEAL_JSON_SHAPE);
    expect(p.length).toBeLessThan(6000);
    const tr = buildMealPrompt('tr', [food('Pınar Cheddar dilim')]);
    expect(tr).toContain('Kayıtlı malzemelerim');
    expect(tr).toContain('- Pınar Cheddar dilim |');
  });
  it('asks for ingredients with a number + unit amount and saveIngredient', () => {
    const p = buildMealPrompt('en');
    expect(p).toMatch(/Split each meal into its ingredients/);
    expect(p).toContain('"2 slices (40 g)"');
    expect(p).toContain('"saveIngredient": true only for a specific product');
    expect(buildMealPrompt('tr')).toContain('"saveIngredient"');
  });
  it('a long ingredient list still fits an Open-in-AI link', () => {
    const many = Array.from({ length: 200 }, (_, i) => food(`Ingredient number ${i}`));
    expect(buildMealPrompt('en', many).length).toBeLessThan(6000);
    expect(buildMealPrompt('tr', many).length).toBeLessThan(6000);
  });
});

describe('parse: saveIngredient', () => {
  it('keeps the flag only when true', () => {
    const r = parseMealJson(
      '{"meals":[{"name":"Toast","saveAsMeal":false,"items":[{"name":"Pınar Cheddar","amount":"2 slices (40 g)","calories":140,"protein_g":8,"carbs_g":1,"fat_g":11.6,"saveIngredient":true},{"name":"Bread","amount":"1 slice (30 g)","calories":80,"protein_g":3,"carbs_g":15,"fat_g":1,"saveIngredient":false}]}]}',
    );
    expect(r.ok && r.meals[0].items.map((i) => i.saveIngredient)).toEqual([true, undefined]);
  });
});
