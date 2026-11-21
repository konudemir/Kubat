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
  it('semantic and data colors are visible on cards', () => {
    for (const k of ['success', 'warning', 'danger', 'protein', 'carbs', 'fat', 'water'] as const) {
      expect(ratio(c[k], c.surface)).toBeGreaterThanOrEqual(3);
    }
  });
});
