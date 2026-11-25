import { amountRatio, parseAmount, scaleBy, withAmount } from '../scale';

const item = { amount: '150 g', calories: '300', protein_g: '20', carbs_g: '30.5', fat_g: '10', fiber_g: '', sugar_g: '3' };

describe('amount scaling', () => {
  it('parses amounts', () => {
    expect(parseAmount('150 g')).toEqual({ value: 150, unit: 'g' });
    expect(parseAmount('1,5 Cups')).toEqual({ value: 1.5, unit: 'cups' });
    expect(parseAmount('200g')).toEqual({ value: 200, unit: 'g' });
    expect(parseAmount('a bowl')).toBeNull();
    expect(parseAmount('0 g')).toBeNull();
  });
  it('ratio only for the same unit', () => {
    expect(amountRatio('150 g', '300 g')).toBe(2);
    expect(amountRatio('150 g', '1 cup')).toBeNull();
    expect(amountRatio('150 g', '')).toBeNull();
  });
  it('scales numbers with the amount', () => {
    expect(withAmount(item, '300 g')).toEqual({ amount: '300 g', calories: '600', protein_g: '40', carbs_g: '61', fat_g: '20', fiber_g: '', sugar_g: '6' });
  });
  it('keeps numbers when the amount has no comparable number', () => {
    expect(withAmount(item, 'one plate')).toEqual({ ...item, amount: 'one plate' });
    expect(withAmount(item, '1')).toEqual({ ...item, amount: '1' });
  });
  it('scaleBy multiplies the amount too', () => {
    expect(scaleBy(item, 0.5)).toEqual({ amount: '75 g', calories: '150', protein_g: '10', carbs_g: '15.3', fat_g: '5', fiber_g: '', sugar_g: '1.5' });
    expect(scaleBy({ ...item, amount: 'bowl' }, 2).amount).toBe('bowl');
  });
});
