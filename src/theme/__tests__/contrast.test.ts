import { darkColors, lightColors, type ColorTokens } from '../tokens';

/** WCAG relative luminance of #RRGGBB. */
function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe.each([
  ['dark', darkColors],
  ['light', lightColors],
] as [string, ColorTokens][])('%s palette contrast', (_, c) => {
  const grounds = [c.bg, c.surface, c.surfaceRaised];
  it('body and secondary text meet WCAG AA (4.5:1) on every surface', () => {
    for (const g of grounds) {
      expect(ratio(c.text, g)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(c.textSecondary, g)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('muted text and the accent stay legible (3:1, large/UI text)', () => {
    for (const g of grounds) {
      expect(ratio(c.textMuted, g)).toBeGreaterThanOrEqual(3);
      expect(ratio(c.accent, g)).toBeGreaterThanOrEqual(3);
    }
  });
  it('text on the accent button meets AA', () => {
    expect(ratio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
  });
  it('semantic and category colors are visible on cards (3:1)', () => {
    for (const k of ['success', 'warning', 'danger', 'calories', 'protein', 'carbs', 'fat', 'water', 'workouts'] as const) {
      expect(ratio(c[k], c.surface)).toBeGreaterThanOrEqual(3);
    }
  });
  it('text stays AA on every tinted card surface', () => {
    for (const g of [c.accentSoft, c.caloriesSoft, c.waterSoft, c.workoutsSoft, c.successSoft, c.dangerSoft]) {
      expect(ratio(c.text, g)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(c.textSecondary, g)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('category colors stay visible on their own tint (rings/bars on tinted cards)', () => {
    expect(ratio(c.calories, c.caloriesSoft)).toBeGreaterThanOrEqual(3);
    expect(ratio(c.water, c.waterSoft)).toBeGreaterThanOrEqual(3);
    expect(ratio(c.workouts, c.workoutsSoft)).toBeGreaterThanOrEqual(3);
    expect(ratio(c.accent, c.accentSoft)).toBeGreaterThanOrEqual(3);
  });
  it('the background is never pure white or pure black', () => {
    expect(c.bg.toUpperCase()).not.toBe('#FFFFFF');
    expect(c.bg.toUpperCase()).not.toBe('#000000');
  });
});
