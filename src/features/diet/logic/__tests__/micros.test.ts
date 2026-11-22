import { formatMicro, microPercent, microsFromJson, parseMicros, scaleMicros, sumMicros } from '../micros';

describe('micros', () => {
  it('reads a micros object or flat keys, drops junk', () => {
    expect(parseMicros({ micros: { sodium_mg: 420, vitamin_c_mg: '12 mg', bogus: 3, iron_mg: -1 } })).toEqual({ sodium_mg: 420, vitamin_c_mg: 12 });
    expect(parseMicros({ name: 'x', calcium_mg: 120 })).toEqual({ calcium_mg: 120 });
    expect(parseMicros({ name: 'x' })).toBeNull();
    expect(parseMicros({ micros: { iron_mg: 5000 } })).toBeNull(); // implausible
  });
  it('sums, scales and formats', () => {
    const s = sumMicros([{ micros: { sodium_mg: 400, iron_mg: 2 } }, { micros: null }, { micros: { sodium_mg: 100 } }]);
    expect(s).toEqual({ sodium_mg: 500, iron_mg: 2 });
    expect(sumMicros([{ micros: null }, {}])).toBeNull();
    expect(scaleMicros({ iron_mg: 2 }, 1.5)).toEqual({ iron_mg: 3 });
    expect(scaleMicros(null, 2)).toBeNull();
    expect(microPercent('vitamin_c_mg', 40)).toBe(50);
    expect(formatMicro('sodium_mg', 1234.4)).toBe('1234 mg');
    expect(formatMicro('vitamin_d_ug', 2.345)).toBe('2.35 µg');
  });
  it('reads stored jsonb', () => {
    expect(microsFromJson({ zinc_mg: 3 })).toEqual({ zinc_mg: 3 });
    expect(microsFromJson('x')).toBeNull();
    expect(microsFromJson(null)).toBeNull();
  });
});
