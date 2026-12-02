import { proteinRange, proteinScaleMax, proteinStatus, referenceWeightKg } from '../proteinRange';

describe('proteinRange', () => {
  it('is 1.6–2.2 g/kg for maintain/gain, rounded to 5 g', () => {
    expect(proteinRange(80, 180, 'maintain')).toMatchObject({ min: 130, max: 175 });
    expect(proteinRange(80, 180, 'gain')).toMatchObject({ min: 130, max: 175 });
    expect(proteinRange(80, null, null)).toMatchObject({ min: 130, max: 175 });
  });
  it('is higher while losing weight', () => {
    expect(proteinRange(80, 180, 'lose')).toMatchObject({ min: 145, max: 190 });
  });
  it('uses an adjusted weight from BMI 30', () => {
    // 175 cm → BMI 25 = 76.6 kg; 120 kg → 76.6 + 0.4 × 43.4 = 93.9 kg
    expect(referenceWeightKg(120, 175)).toBeCloseTo(93.9, 1);
    expect(referenceWeightKg(85, 175)).toBe(85);
    expect(proteinRange(120, 175, 'maintain')).toMatchObject({ min: 150, max: 205 });
  });
  it('needs a weight', () => {
    expect(proteinRange(null, 180, 'lose')).toBeNull();
    expect(proteinRange(0, 180, 'lose')).toBeNull();
  });
});

describe('proteinStatus', () => {
  const r = { min: 130, max: 175 };
  it('below / in / above', () => {
    expect(proteinStatus(92.4, r)).toEqual({ kind: 'below', toMin: 38, toMax: 83 });
    expect(proteinStatus(130, r)).toEqual({ kind: 'in', room: 45 });
    expect(proteinStatus(175, r)).toEqual({ kind: 'in', room: 0 });
    expect(proteinStatus(190, r)).toEqual({ kind: 'above', over: 15 });
    expect(proteinStatus(-5, r)).toEqual({ kind: 'below', toMin: 130, toMax: 175 });
  });
  it('scale fits everything', () => {
    expect(proteinScaleMax(50, r, 150)).toBeCloseTo(175 * 1.15);
    expect(proteinScaleMax(300, r, 150)).toBeCloseTo(345);
    expect(proteinScaleMax(0, null, 0)).toBe(1);
  });
});
