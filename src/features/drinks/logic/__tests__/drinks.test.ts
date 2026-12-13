import { alcoholGrams, caffeineNow, dayTotals, standardDrinks } from '../calc';
import { DRINK_PRESETS } from '../catalog';
import { DRIVING_LIMIT, promille, widmarkR } from '../promille';

const H = 3_600_000;

describe('drinks math', () => {
  it('alcohol grams and standard drinks', () => {
    expect(alcoholGrams(500, 5)).toBe(19.7);
    expect(alcoholGrams(0, 5)).toBe(0);
    expect(standardDrinks(19.7)).toBe(2);
  });
  it('day totals', () => {
    const rows = [
      { date: '2026-12-13', logged_at: '2026-12-13T08:00:00Z', kind: 'caffeine', caffeine_mg: 95, alcohol_g: 0, calories: 2 },
      { date: '2026-12-13', logged_at: '2026-12-13T20:00:00Z', kind: 'alcohol', caffeine_mg: 0, alcohol_g: 19.7, calories: 215 },
      { date: '2026-12-12', logged_at: '2026-12-12T20:00:00Z', kind: 'alcohol', caffeine_mg: 0, alcohol_g: 19.7, calories: 215 },
    ];
    expect(dayTotals(rows, '2026-12-13')).toEqual({ caffeineMg: 95, alcoholG: 19.7, standardDrinks: 2, kcal: 217, caffeineCount: 1, alcoholCount: 1 });
  });
  it('caffeine halves every 5 hours', () => {
    const at = Date.parse('2026-12-13T08:00:00Z');
    expect(caffeineNow([{ date: '', logged_at: '2026-12-13T08:00:00Z', kind: 'caffeine', caffeine_mg: 200, alcohol_g: 0, calories: 0 }], at + 5 * H)).toBe(100);
  });
  it('every preset is valid', () => {
    for (const p of DRINK_PRESETS) {
      expect(p.kind === 'alcohol' ? (p.abv ?? 0) > 0 : (p.caffeineMg ?? 0) > 0).toBe(true);
      expect(p.kcal).toBeGreaterThanOrEqual(0);
    }
    expect(new Set(DRINK_PRESETS.map((p) => p.key)).size).toBe(DRINK_PRESETS.length);
  });
});

describe('promille', () => {
  const t0 = Date.parse('2026-12-13T20:00:00Z');
  it('is zero without drinks or weight', () => {
    expect(promille([], 80, 'male', t0).now).toBe(0);
    expect(promille([{ at: t0, grams: 20 }], 0, 'male', t0).now).toBe(0);
  });
  it('rises, peaks after absorption, then falls 0.15 per hour', () => {
    // 40 g, 80 kg man: Widmark peak ≈ 40 / (0.68 × 80) = 0.735 minus elimination during absorption
    const r = promille([{ at: t0, grams: 40 }], 80, 'male', t0 + 30 * 60_000);
    expect(r.peak).toBeGreaterThan(0.6);
    expect(r.peak).toBeLessThan(0.74);
    expect(r.now).toBeCloseTo(r.peak, 1);
    expect(r.soberAt).not.toBeNull();
    const hours = ((r.soberAt ?? 0) - t0) / H;
    expect(hours).toBeGreaterThan(4.5);
    expect(hours).toBeLessThan(5.5);
    expect(r.underLimitAt).not.toBeNull();
  });
  it('women reach a higher level from the same drink', () => {
    const m = promille([{ at: t0, grams: 30 }], 70, 'male', t0 + H);
    const f = promille([{ at: t0, grams: 30 }], 70, 'female', t0 + H);
    expect(f.now).toBeGreaterThan(m.now);
    expect(widmarkR(null)).toBe(0.6);
  });
  it('already sober: no times', () => {
    const r = promille([{ at: t0, grams: 10 }], 80, 'male', t0 + 10 * H);
    expect(r.now).toBe(0);
    expect(r.soberAt).toBeNull();
    expect(r.underLimitAt).toBeNull();
    expect(DRIVING_LIMIT).toBe(0.5);
  });
});
