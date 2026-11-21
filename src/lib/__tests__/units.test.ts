import {
  formatLength,
  lengthFromDisplay,
  lengthToDisplay,
  lengthUnitFor,
  defaultUnitsForRegion,
  distanceToDisplay,
  formatDistance,
  formatWater,
  formatWeight,
  kgToLb,
  lbToKg,
  metersPerUnit,
  parseDecimal,
  trimNumber,
  waterFromDisplay,
  waterToDisplay,
  weightFromDisplay,
  weightToDisplay,
} from '../units';

describe('weight', () => {
  it('kg <-> lb', () => {
    expect(kgToLb(100)).toBeCloseTo(220.462, 3);
    expect(lbToKg(225)).toBeCloseTo(102.058, 3);
  });
  it('round-trips display values', () => {
    expect(weightToDisplay(weightFromDisplay(135, 'lb'), 'lb')).toBeCloseTo(135, 10);
    expect(weightFromDisplay(60, 'kg')).toBe(60);
  });
  it('formats', () => {
    expect(formatWeight(60, 'kg')).toBe('60 kg');
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
  });
});

describe('distance', () => {
  it('meters to km / mi', () => {
    expect(distanceToDisplay(5000, 'km')).toBe(5);
    expect(distanceToDisplay(1609.344, 'mi')).toBe(1);
    expect(metersPerUnit('mi')).toBe(1609.344);
  });
  it('formats with 2 decimals', () => expect(formatDistance(5234, 'km')).toBe('5.23 km'));
});

describe('water', () => {
  it('ml <-> fl oz', () => {
    expect(waterToDisplay(29.5735295625, 'floz')).toBeCloseTo(1);
    expect(waterFromDisplay(8, 'floz')).toBeCloseTo(236.6, 1);
  });
  it('formats', () => {
    expect(formatWater(250, 'ml')).toBe('250 ml');
    expect(formatWater(500, 'floz')).toBe('16.9 fl oz');
  });
});

describe('helpers', () => {
  it('trimNumber', () => {
    expect(trimNumber(62.5)).toBe('62.5');
    expect(trimNumber(62.0)).toBe('62');
    expect(trimNumber(62.456, 2)).toBe('62.46');
    expect(trimNumber(NaN)).toBe('0');
  });
  it('parseDecimal accepts comma decimals', () => {
    expect(parseDecimal('62,5')).toBe(62.5);
    expect(parseDecimal(' 80 ')).toBe(80);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });
});

describe('defaultUnitsForRegion', () => {
  it('Turkey / EU metric', () => {
    expect(defaultUnitsForRegion('TR')).toEqual({ weight: 'kg', distance: 'km', water: 'ml' });
    expect(defaultUnitsForRegion('DE')).toEqual({ weight: 'kg', distance: 'km', water: 'ml' });
  });
  it('US imperial', () => expect(defaultUnitsForRegion('us')).toEqual({ weight: 'lb', distance: 'mi', water: 'floz' }));
  it('UK miles', () => expect(defaultUnitsForRegion('GB').distance).toBe('mi'));
  it('unknown -> metric', () => expect(defaultUnitsForRegion(null).weight).toBe('kg'));
});


describe('body lengths', () => {
  it('follows the weight unit', () => {
    expect(lengthUnitFor('kg')).toBe('cm');
    expect(lengthUnitFor('lb')).toBe('in');
  });
  it('converts cm <-> in', () => {
    expect(lengthToDisplay(2.54, 'in')).toBeCloseTo(1);
    expect(lengthFromDisplay(10, 'in')).toBeCloseTo(25.4);
    expect(lengthToDisplay(80, 'cm')).toBe(80);
    expect(formatLength(81.28, 'in')).toBe('32 in');
    expect(formatLength(82.5, 'cm')).toBe('82.5 cm');
  });
});

describe('groupNumber', () => {
  const { groupNumber } = jest.requireActual('../units') as typeof import('../units');
  it('groups thousands and trims decimals', () => {
    expect(groupNumber(4250)).toBe('4,250');
    expect(groupNumber(1234567.891, 1)).toBe('1,234,567.9');
    expect(groupNumber(82.5, 1)).toBe('82.5');
    expect(groupNumber(80, 1)).toBe('80');
    expect(groupNumber(-1500)).toBe('-1,500');
    expect(groupNumber(NaN)).toBe('0');
  });
});
