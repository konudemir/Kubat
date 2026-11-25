import { isBarcode, itemFor, productToFood } from '../barcode';

const product = {
  product_name: 'Yoğurt',
  product_name_en: 'Yogurt',
  brands: 'Sütaş, Other',
  serving_quantity: '150',
  nutriments: { 'energy-kcal_100g': 61.4, proteins_100g: 3.5, carbohydrates_100g: '4,7', fat_100g: 3.1, sugars_100g: 4.7 },
};

describe('barcode products', () => {
  it('validates codes', () => {
    expect(isBarcode('8690504012345')).toBe(true);
    expect(isBarcode('12ab')).toBe(false);
  });
  it('reads Open Food Facts fields', () => {
    const f = productToFood('869', product, 'en');
    expect(f).toEqual({
      code: '869',
      name: 'Yogurt',
      brand: 'Sütaş',
      per100: { calories: 61, protein_g: 3.5, carbs_g: 4.7, fat_g: 3.1, fiber_g: null, sugar_g: 4.7 },
      servingG: 150,
      unit: 'g',
    });
    expect(productToFood('869', product, 'tr')?.name).toBe('Yoğurt');
  });
  it('kJ only → kcal; no energy → null', () => {
    expect(productToFood('1', { nutriments: { 'energy-kj_100g': 418.4 } }, 'en')?.per100.calories).toBe(100);
    expect(productToFood('1', { product_name: 'x', nutriments: {} }, 'en')).toBeNull();
    expect(productToFood('1', null, 'en')).toBeNull();
  });
  it('ml products', () => expect(productToFood('1', { serving_size: '250 ml', nutriments: { 'energy-kcal_100g': 42 } }, 'en')?.unit).toBe('ml'));
  it('item for an amount', () => {
    const f = productToFood('869', product, 'en')!;
    expect(itemFor(f, 150)).toEqual({ name: 'Yogurt (Sütaş)', amount: '150 g', calories: 92, protein_g: 5.3, carbs_g: 7.1, fat_g: 4.7, fiber_g: null, sugar_g: 7.1 });
  });
});
