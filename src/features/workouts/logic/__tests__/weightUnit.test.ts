import { lbToKg, weightToDisplay } from '@/lib/units';
import { defaultWeightUnit, equipmentFromName, readUnitMap, warmupKg } from '../weightUnit';

const ex = (equipment: string, name = 'X') => ({ equipment, name });

describe('weight unit per exercise', () => {
  it('machines and cables lb, dumbbells kg, the rest follows the app', () => {
    for (const app of ['kg', 'lb'] as const) {
      expect(defaultWeightUnit(ex('machine'), app)).toBe('lb');
      expect(defaultWeightUnit(ex('cable'), app)).toBe('lb');
      expect(defaultWeightUnit(ex('dumbbell'), app)).toBe('kg');
      expect(defaultWeightUnit(ex('barbell'), app)).toBe(app);
      expect(defaultWeightUnit(undefined, app)).toBe(app);
    }
  });
  it('uses the name when the equipment is "other"', () => {
    expect(defaultWeightUnit(ex('other', 'Glute Drive (Machine)'), 'kg')).toBe('lb');
    expect(defaultWeightUnit(ex('barbell', 'Landmine machine'), 'kg')).toBe('kg');
    expect(equipmentFromName('Squat (Smith Machine)')).toBe('machine');
    expect(equipmentFromName('Lateral Raise (Dumbbell)')).toBe('dumbbell');
    expect(equipmentFromName('Plank')).toBe('other');
  });
  it('warm-ups land on a loadable step in the unit', () => {
    expect(warmupKg(60, 'kg')).toBe(30);
    expect(weightToDisplay(warmupKg(lbToKg(130), 'lb'), 'lb')).toBeCloseTo(65, 6);
  });
  it('reads only valid units', () => {
    expect(readUnitMap({ a: 'kg', b: 'lb', c: 'st', d: 1 })).toEqual({ a: 'kg', b: 'lb' });
    expect(readUnitMap(null)).toEqual({});
    expect(readUnitMap(['kg'])).toEqual({});
  });
});
