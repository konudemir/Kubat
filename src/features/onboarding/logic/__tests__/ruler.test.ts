import { isMultiple } from '../ruler';

describe('ruler round-value ticks', () => {
  it('detects multiples with float steps', () => {
    expect(isMultiple(170, 10)).toBe(true);
    expect(isMultiple(167, 10)).toBe(false);
    expect(isMultiple(32.5, 2.5)).toBe(true);
    expect(isMultiple(0.1 + 0.2, 0.3)).toBe(true);
    expect(isMultiple(5, 0)).toBe(false);
  });
});
