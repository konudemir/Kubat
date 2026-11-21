import { parseWaterInput, waterPresets } from '../water';

describe('waterPresets', () => {
  it('uses 250 / 500 ml glasses in metric', () => {
    expect(waterPresets('ml')).toEqual({ small: 250, large: 500, chips: [100, 330, 750, 1000] });
  });
  it('uses 8 / 16 fl oz glasses in imperial (stored as ml)', () => {
    const p = waterPresets('floz');
    expect(p.small).toBe(237);
    expect(p.large).toBe(473);
  });
});

describe('parseWaterInput', () => {
  it('parses ml and fl oz, accepting comma decimals', () => {
    expect(parseWaterInput('330', 'ml')).toBe(330);
    expect(parseWaterInput('12', 'floz')).toBe(355);
    expect(parseWaterInput('0,5', 'ml')).toBe(1);
  });
  it('rejects empty, zero, negative, junk and huge amounts', () => {
    expect(parseWaterInput('', 'ml')).toBeNull();
    expect(parseWaterInput('0', 'ml')).toBeNull();
    expect(parseWaterInput('-50', 'ml')).toBeNull();
    expect(parseWaterInput('abc', 'ml')).toBeNull();
    expect(parseWaterInput('6000', 'ml')).toBeNull();
  });
});
