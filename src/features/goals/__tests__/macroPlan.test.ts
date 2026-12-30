import type { MacroPlan } from '@/lib/settings';
import { macroKcal, type MacroTargets } from '../logic';
import { fitMacros, readMacroPlan, restKcal, setGrams, setShare, shownShares, splitFromGrams, toggleLock } from '../macroPlan';

const t: MacroTargets = { calories: 2200, protein_g: 140, carbs_g: 230, fat_g: 80 };
const none: MacroPlan = { locked: [], split: null };
const protein: MacroPlan = { locked: ['protein_g'], split: null };
const percents: MacroPlan = { locked: ['protein_g'], split: { carbs_g: 60, fat_g: 40 } };

describe('fitMacros', () => {
  it('keeps locked protein and shrinks only carbs and fat', () => {
    const r = fitMacros(t, 1800, protein);
    expect(r.protein_g).toBe(140);
    expect(r.carbs_g).toBeLessThan(230);
    expect(r.fat_g).toBeLessThan(80);
    expect(Math.abs(macroKcal(r) - 1800)).toBeLessThan(10);
    expect(r.carbs_g / r.fat_g).toBeCloseTo(230 / 80, 1);
  });
  it('shares the rest by the chosen percentages', () => {
    // 1800 − 560 = 1240 → 744 kcal carbs, 496 kcal fat
    expect(fitMacros(t, 1800, percents)).toEqual({ calories: 1800, protein_g: 140, carbs_g: 186, fat_g: 55 });
  });
  it('two locked: the third takes everything left', () => {
    expect(fitMacros(t, 1800, { locked: ['protein_g', 'fat_g'], split: null })).toEqual({ calories: 1800, protein_g: 140, carbs_g: 130, fat_g: 80 });
  });
  it('never goes negative, and recovers from zero', () => {
    const low = fitMacros(t, 500, protein);
    expect(low).toEqual({ calories: 500, protein_g: 140, carbs_g: 0, fat_g: 0 });
    expect(restKcal(low, protein)).toBe(-60);
    const back = fitMacros(low, 1800, protein);
    expect(Math.abs(macroKcal(back) - 1800)).toBeLessThan(10);
  });
});

describe('editing', () => {
  it('locking never changes grams, keeps percentages in step and leaves one macro free', () => {
    const p = toggleLock(t, { locked: [], split: splitFromGrams(t, none) }, 'protein_g');
    expect(p.locked).toEqual(['protein_g']);
    expect(p.split?.protein_g).toBeUndefined();
    expect((p.split?.carbs_g ?? 0) + (p.split?.fat_g ?? 0)).toBeCloseTo(100);
    const two = toggleLock(t, p, 'fat_g');
    expect(toggleLock(t, two, 'carbs_g')).toBe(two);
    expect(toggleLock(t, two, 'protein_g').locked).toEqual(['fat_g']);
  });
  it('one share moves the others', () => {
    expect(setShare(percents, 'fat_g', 30).split).toEqual({ fat_g: 30, carbs_g: 70 });
    expect(setShare({ locked: [], split: { protein_g: 30, carbs_g: 40, fat_g: 30 } }, 'protein_g', 65).split).toEqual({ protein_g: 65, carbs_g: 20, fat_g: 15 });
    expect(setShare(percents, 'fat_g', 150).split).toEqual({ fat_g: 100, carbs_g: 0 });
  });
  it('typed grams stay as typed and the other macro takes the remainder', () => {
    const r = setGrams(t, percents, 'fat_g', 62);
    expect(r.targets.fat_g).toBe(62);
    expect(Math.abs(macroKcal(r.targets) - 2200)).toBeLessThan(5);
    expect(setGrams(t, none, 'fat_g', 62)).toEqual({ targets: { ...t, fat_g: 62 }, plan: none });
  });
  it('a new locked amount refits the others by percentage', () => {
    const r = setGrams(t, percents, 'protein_g', 160);
    expect(r.plan).toBe(percents);
    expect(r.targets).toEqual({ calories: 2200, protein_g: 160, carbs_g: 234, fat_g: 69 });
  });
  it('shown percents add up to 100', () => {
    expect(shownShares({ locked: [], split: { protein_g: 33.4, carbs_g: 33.3, fat_g: 33.3 } }).map((s) => s.pct)).toEqual([33, 33, 34]);
    expect(shownShares(none)).toEqual([]);
  });
});

it('readMacroPlan drops anything invalid', () => {
  expect(readMacroPlan(null)).toEqual(none);
  expect(readMacroPlan({ locked: ['x', 'fat_g'], split: 'no' })).toEqual({ locked: ['fat_g'], split: null });
  expect(readMacroPlan({ locked: ['protein_g', 'carbs_g', 'fat_g'] }).locked).toHaveLength(2);
  expect(readMacroPlan({ locked: ['protein_g'], split: { carbs_g: 60, fat_g: 40 } })).toEqual(percents);
});
