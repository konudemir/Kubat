import { creatineGrams, creatineInItems, isCreatineItem } from '../logic';

describe('creatine in meals', () => {
  it('recognises creatine items in English and Turkish', () => {
    expect(isCreatineItem('Creatine')).toBe(true);
    expect(isCreatineItem('Creatine monohydrate')).toBe(true);
    expect(isCreatineItem('KREATİN')).toBe(true);
    expect(isCreatineItem('Kreatin monohidrat')).toBe(true);
    expect(isCreatineItem('Protein shake')).toBe(false);
    expect(isCreatineItem('Creatinine test')).toBe(false);
  });
  it('reads grams from the amount', () => {
    expect(creatineGrams('5 g')).toBe(5);
    expect(creatineGrams('1 scoop (5 g)')).toBe(5);
    expect(creatineGrams('5000 mg')).toBe(5);
    expect(creatineGrams('1 scoop')).toBeNull();
    expect(creatineGrams('')).toBeNull();
  });
  it('finds the dose in a meal', () => {
    expect(creatineInItems([{ name: 'Oats', amount: '50 g' }])).toBeNull();
    expect(creatineInItems([{ name: 'Oats', amount: '50 g' }, { name: 'Creatine', amount: '5 g' }])).toEqual({ dose: 5 });
    expect(creatineInItems([{ name: 'Creatine', amount: '1 scoop' }])).toEqual({ dose: null });
  });
});

import { buildMealPrompt } from '@/features/diet/logic/prompt';

describe('meal prompt', () => {
  it('asks for macros in the summary and creatine only when mentioned', () => {
    for (const lang of ['en', 'tr'] as const) {
      const p = buildMealPrompt(lang);
      expect(p).toMatch(/650 kcal · P 45 g/);
      expect(p).toMatch(lang === 'en' ? /Creatine: only if I mention it/ : /Kreatin: yalnızca ben bahsedersem/);
    }
  });
});
