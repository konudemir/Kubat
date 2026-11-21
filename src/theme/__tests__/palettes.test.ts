import { mix, PALETTES } from '../palettes';
import type { ColorTokens } from '../tokens';

function lum(h: string): number {
  const n = parseInt(h.slice(1), 16);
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

describe('preview palettes', () => {
  it('7 light + 3 dark, unique ids', () => {
    expect(PALETTES.filter((p) => p.mode === 'light')).toHaveLength(7);
    expect(PALETTES.filter((p) => p.mode === 'dark')).toHaveLength(3);
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(10);
  });

  it('mix blends hex colors', () => {
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mix('#FF0000', '#0000FF', 0)).toBe('#FF0000');
  });

  describe.each(PALETTES.map((p) => [p.name, p.colors] as [string, ColorTokens]))('%s', (_, c) => {
    const grounds = [c.bg, c.surface, c.surfaceRaised];
    it('text AA on every surface', () => {
      for (const g of grounds) {
        expect(ratio(c.text, g)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(c.textSecondary, g)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(c.textMuted, g)).toBeGreaterThanOrEqual(3);
      }
    });
    it('accent visible and button text AA', () => {
      for (const g of grounds) expect(ratio(c.accent, g)).toBeGreaterThanOrEqual(3);
      expect(ratio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
    });
    it('category and semantic colors 3:1 on cards and on their tints', () => {
      for (const k of ['success', 'warning', 'danger', 'calories', 'protein', 'carbs', 'fat', 'water', 'workouts'] as const) {
        expect(ratio(c[k], c.surface)).toBeGreaterThanOrEqual(3);
      }
      expect(ratio(c.calories, c.caloriesSoft)).toBeGreaterThanOrEqual(3);
      expect(ratio(c.water, c.waterSoft)).toBeGreaterThanOrEqual(3);
      expect(ratio(c.workouts, c.workoutsSoft)).toBeGreaterThanOrEqual(3);
    });
    it('text AA on tinted cards', () => {
      for (const g of [c.accentSoft, c.caloriesSoft, c.waterSoft, c.workoutsSoft, c.successSoft, c.dangerSoft]) {
        expect(ratio(c.text, g)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(c.textSecondary, g)).toBeGreaterThanOrEqual(4.5);
      }
    });
    it('background is never pure white or black', () => {
      expect(['#FFFFFF', '#000000']).not.toContain(c.bg.toUpperCase());
    });
  });
});
