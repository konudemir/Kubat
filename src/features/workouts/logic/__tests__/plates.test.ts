import { DEFAULT_PLATES, groupPlates, platesFor } from '../plates';

describe('platesFor', () => {
  const kg = DEFAULT_PLATES.kg;
  it('100 kg = 25 + 15 each side', () => {
    const r = platesFor(100, kg);
    expect(r.perSide).toEqual([25, 15]);
    expect(r.loaded).toBe(100);
    expect(r.missing).toBe(0);
  });
  it('62.5 kg uses small plates', () => expect(platesFor(62.5, kg).perSide).toEqual([20, 1.25]));
  it('below the bar loads nothing', () => {
    const r = platesFor(15, kg);
    expect(r.perSide).toEqual([]);
    expect(r.loaded).toBe(20);
  });
  it('reports what can not be made', () => {
    const r = platesFor(101, kg);
    expect(r.loaded).toBe(100);
    expect(r.missing).toBe(1);
  });
  it('repeats a plate size', () => expect(platesFor(140, kg).perSide).toEqual([25, 25, 10]));
  it('lb setup', () => expect(platesFor(225, DEFAULT_PLATES.lb).perSide).toEqual([45, 45]));
  it('no bar (0) and decimals', () => expect(platesFor(7.5, { bar: 0, plates: [2.5, 1.25] }).perSide).toEqual([2.5, 1.25]));
  it('groups', () => expect(groupPlates([20, 20, 5])).toEqual([{ plate: 20, count: 2 }, { plate: 5, count: 1 }]));
});
