import { formatQty, parseQty, qtyRatio, readNumber, stepQty, unitOptions, valueIn } from '../amount';
import { multiplyItem, setNumber, setQuantity, setUnit, stepItem, typeAmount } from '../ingredient';

describe('parseQty', () => {
  it('reads numbers, fractions and units', () => {
    expect(readNumber('1 1/2')).toBe(1.5);
    expect(readNumber('1½')).toBe(1.5);
    expect(readNumber('2,5')).toBe(2.5);
    expect(parseQty('150 g')).toMatchObject({ value: 150, key: 'g', dim: 'mass', eq: null });
    expect(parseQty('200g')).toMatchObject({ value: 200, key: 'g' });
    expect(parseQty('½ avocado')).toMatchObject({ value: 0.5, key: 'avocado' });
    expect(parseQty('2 Tablespoons')).toMatchObject({ value: 2, key: 'tbsp', dim: 'volume' });
    expect(parseQty('1,5 yemek kaşığı')).toMatchObject({ value: 1.5, key: 'tbsp' });
    expect(parseQty('a handful')).toBeNull();
    expect(parseQty('0 g')).toBeNull();
    expect(parseQty('')).toBeNull();
  });
  it('reads the bracketed weight', () => {
    expect(parseQty('2 slices (40 g)')).toMatchObject({ value: 2, unit: 'slices', key: 'slice', eq: { value: 40, key: 'g' } });
    expect(parseQty('1 tbsp (~14 g)')).toMatchObject({ key: 'tbsp', eq: { value: 14, key: 'g' } });
    expect(parseQty('2 dilim (40 gr)')).toMatchObject({ key: 'dilim', eq: { value: 40, key: 'g' } });
    expect(parseQty('1 cup (240 ml)')?.eq).toBeNull(); // same kind: nothing new
  });
  it('reads old "1.5 × 150 g" portions', () => {
    expect(parseQty('1.5 × 150 g')).toMatchObject({ value: 225, key: 'g' });
  });
});

describe('ratios and conversion', () => {
  it('compares same and convertible units', () => {
    expect(qtyRatio(parseQty('1 slice'), parseQty('3 slices'))).toBe(3);
    expect(qtyRatio(parseQty('1 tbsp'), parseQty('30 ml'))).toBe(2);
    expect(qtyRatio(parseQty('2 slices (40 g)'), parseQty('60 g'))).toBe(1.5);
    expect(qtyRatio(parseQty('150 g'), parseQty('1 cup'))).toBeNull();
    expect(qtyRatio(parseQty('150 g'), parseQty('2'))).toBeNull();
  });
  it('values in other units', () => {
    const q = parseQty('2 slices (40 g)')!;
    expect(valueIn(q, 1, 'g')).toBe(40);
    expect(valueIn(q, 1.5, 'slice')).toBe(3);
    expect(valueIn(q, 1, 'tbsp')).toBeNull();
  });
  it('offers the units an ingredient converts to', () => {
    expect(unitOptions(parseQty('2 slices (40 g)')!, 'en').map((o) => o.key)).toEqual(['slice', 'g']);
    expect(unitOptions(parseQty('1 tbsp')!, 'en').map((o) => o.key)).toEqual(['tbsp', 'ml', 'tsp', 'cup']);
    expect(unitOptions(parseQty('100 g')!, 'en', true).map((o) => o.key)).toEqual(['g', 'oz']);
    expect(unitOptions(parseQty('1 tbsp')!, 'tr').map((o) => o.label)).toEqual(['yemek kaşığı', 'ml', 'çay kaşığı', 'su bardağı']);
  });
  it('writes amounts back, plural and bracket included', () => {
    const q = parseQty('1 slice (20 g)')!;
    expect(formatQty(q, 'slice', 3, 3, 'en')).toBe('3 slices (60 g)');
    expect(formatQty(parseQty('2 Large eggs')!, 'large', 1, 0.5, 'en')).toBe('1 Large egg');
    expect(formatQty(q, 'g', 45, 2.25, 'en')).toBe('45 g');
  });
  it('steps on a grid and never reaches zero', () => {
    expect(stepQty('g', 153, 1)).toBe(160);
    expect(stepQty('g', 153, -1)).toBe(150);
    expect(stepQty('slice', 1, -1)).toBe(0.5);
    expect(stepQty('slice', 2, 1)).toBe(3);
    expect(stepQty('tbsp', 1, 1)).toBe(1.5);
  });
});

describe('editing an ingredient', () => {
  const cheese = { amount: '1 slice (20 g)', calories: '70', protein_g: '4', carbs_g: '0.5', fat_g: '5.8', fiber_g: '', sugar_g: '0.3' };
  it('steps the amount and scales from the base', () => {
    const two = stepItem(cheese, 1, 'en');
    expect(two).toMatchObject({ amount: '2 slices (40 g)', calories: '140', protein_g: '8', fat_g: '11.6' });
    const back = stepItem(two, -1, 'en');
    expect(back).toMatchObject({ amount: '1 slice (20 g)', calories: '70', fat_g: '5.8' });
  });
  it('switches unit without changing the numbers', () => {
    const g = setUnit(stepItem(cheese, 1, 'en'), 'g', 'en');
    expect(g).toMatchObject({ amount: '40 g', calories: '140' });
    expect(setQuantity(g, 30, 'en')).toMatchObject({ amount: '30 g', calories: '105' });
    expect(setUnit(g, 'slice', 'en')).toMatchObject({ amount: '2 slices (40 g)', calories: '140' });
  });
  it('multiplies', () => {
    expect(multiplyItem(cheese, 0.5, 'en')).toMatchObject({ amount: '0.5 slices (10 g)', calories: '35' });
  });
  it('typed amounts scale when comparable, else keep the numbers', () => {
    expect(typeAmount(cheese, '60 g')).toMatchObject({ calories: '210' });
    const partial = typeAmount(cheese, '2');
    expect(partial).toMatchObject({ amount: '2', calories: '70' });
    expect(typeAmount(partial, '2 slices')).toMatchObject({ calories: '140' });
  });
  it('a typed number becomes the new base', () => {
    const edited = setNumber(cheese, 'calories', '80');
    expect(stepItem(edited, 1, 'en')).toMatchObject({ calories: '160' });
  });
  it('rebases when the unit has no link to the base', () => {
    const bowl = typeAmount({ ...cheese, amount: '150 g' }, '1 bowl');
    expect(stepItem(bowl, 1, 'en')).toMatchObject({ amount: '2 bowls', calories: '140' });
  });
});
