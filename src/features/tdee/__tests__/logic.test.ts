import { addDays } from '@/lib/dates';
import type { DayFlagStatus } from '@/features/diet/logic/dayFlags';
import { creatineWaterKg, emaTrend, estimateTdee, formatMaintenance, linearRegression, maintenanceFrom, MIN_VALID_DAYS, type TdeeInput } from '../logic';

const TODAY = '2026-11-22';

/** n days of intake ending yesterday. */
function intake(n: number, kcal: number | ((i: number) => number), end = addDays(TODAY, -1)): Map<string, number> {
  const m = new Map<string, number>();
  for (let i = 0; i < n; i++) m.set(addDays(end, -i), typeof kcal === 'number' ? kcal : kcal(i));
  return m;
}

/** Daily weigh-ins from `days` ago to today, changing linearly by kgPerDay (+ optional noise). */
function weights(days: number, startKg: number, kgPerDay: number, noise: (i: number) => number = () => 0) {
  const out: { date: string; weight_kg: number }[] = [];
  for (let i = days; i >= 0; i--) {
    const k = days - i;
    out.push({ date: addDays(TODAY, -i), weight_kg: startKg + kgPerDay * k + noise(k) });
  }
  return out;
}

const base = (p: Partial<TdeeInput> = {}): TdeeInput => ({
  kcalByDay: intake(21, 2500),
  weights: weights(21, 80, 0),
  flags: new Map(),
  today: TODAY,
  threshold: 1000,
  ...p,
});

describe('linearRegression', () => {
  it('fits a straight line exactly', () => {
    const r = linearRegression([0, 1, 2, 3].map((x) => ({ x, y: 2 + 0.5 * x })))!;
    expect(r.slope).toBeCloseTo(0.5);
    expect(r.intercept).toBeCloseTo(2);
    expect(r.seSlope).toBeCloseTo(0);
  });
  it('needs 3 points with x spread', () => {
    expect(linearRegression([{ x: 0, y: 1 }, { x: 1, y: 2 }])).toBeNull();
    expect(linearRegression([{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 3 }])).toBeNull();
  });
});

describe('estimateTdee', () => {
  it('stable weight -> TDEE equals average intake', () => {
    const r = estimateTdee(base());
    expect(r.kind).toBe('adaptive');
    if (r.kind !== 'adaptive') return;
    expect(r.kcal).toBe(2500);
    expect(r.days).toBe(21);
    expect(r.plusMinus).toBeGreaterThanOrEqual(50);
  });

  it('losing 0.5 kg/week on 2000 kcal -> about 2550 kcal maintenance', () => {
    // 0.5 kg/week = 0.0714 kg/day × 7700 = 550 kcal/day deficit
    const r = estimateTdee(base({ kcalByDay: intake(21, 2000), weights: weights(21, 85, -0.5 / 7) }));
    expect(r.kind).toBe('adaptive');
    if (r.kind === 'adaptive') {
      expect(r.kcal).toBe(2550);
      expect(r.weightChangeKg).toBeCloseTo(-1.5, 1);
    }
  });

  it('gaining on a surplus -> TDEE below intake', () => {
    const r = estimateTdee(base({ kcalByDay: intake(21, 3000), weights: weights(21, 70, 0.25 / 7) }));
    expect(r.kind === 'adaptive' && r.kcal).toBe(2730);
  });

  it('uses the trend, not two raw weigh-ins (noisy first/last points barely matter)', () => {
    // Big water spike on the last day only (+1.5 kg): two-point math would say ~+1.5 kg in 3 weeks.
    const noisy = weights(21, 80, 0, (k) => (k === 21 ? 1.5 : k % 2 ? 0.3 : -0.3));
    const r = estimateTdee(base({ weights: noisy }));
    expect(r.kind).toBe('adaptive');
    if (r.kind === 'adaptive') expect(Math.abs(r.kcal - 2500)).toBeLessThan(300);
  });

  it('noise widens the ± range', () => {
    const clean = estimateTdee(base());
    const noisy = estimateTdee(base({ weights: weights(21, 80, 0, (k) => (k % 2 ? 0.8 : -0.8)), kcalByDay: intake(21, (i) => (i % 2 ? 1800 : 3200)) }));
    expect(clean.kind === 'adaptive' && noisy.kind === 'adaptive' && noisy.plusMinus > clean.plusMinus).toBe(true);
  });

  it('fewer than 14 valid days -> insufficient (days)', () => {
    const r = estimateTdee(base({ kcalByDay: intake(MIN_VALID_DAYS - 1, 2500) }));
    expect(r).toMatchObject({ kind: 'insufficient', reason: 'days', validDays: 13 });
  });

  it('grows the window up to 28 days to find 14 valid days', () => {
    // 14 logged days spread over the last 28 (every other day)
    const m = new Map<string, number>();
    for (let i = 0; i < 28; i += 2) m.set(addDays(TODAY, -1 - i), 2400);
    const r = estimateTdee(base({ kcalByDay: m, weights: weights(28, 80, 0) }));
    expect(r.kind).toBe('adaptive');
    if (r.kind === 'adaptive') {
      expect(r.days).toBe(14);
      expect(r.start).toBe(addDays(TODAY, -27));
    }
  });

  it('too few weigh-ins -> insufficient (weights)', () => {
    const few = weights(21, 80, 0).filter((_, i) => i % 8 === 0); // 3 weigh-ins
    expect(estimateTdee(base({ weights: few }))).toMatchObject({ kind: 'insufficient', reason: 'weights' });
  });

  it('ignores today (still being logged)', () => {
    const m = intake(21, 2500);
    m.set(TODAY, 300);
    const r = estimateTdee(base({ kcalByDay: m }));
    expect(r.kind === 'adaptive' && r.kcal).toBe(2500);
  });

  describe('valid days', () => {
    it('drops days answered "not a full day" and unanswered low days', () => {
      const m = intake(21, 2500);
      const low = addDays(TODAY, -3);
      const partial = addDays(TODAY, -5);
      m.set(low, 600); // below threshold, not answered -> excluded
      m.set(partial, 1500); // answered No -> excluded
      const flags = new Map<string, DayFlagStatus>([[partial, 'partial']]);
      const r = estimateTdee(base({ kcalByDay: m, flags }));
      expect(r.kind === 'adaptive' && r.days).toBe(19);
      expect(r.kind === 'adaptive' && r.kcal).toBe(2500);
    });
    it('keeps a low day confirmed as full', () => {
      const m = intake(21, 2500);
      const low = addDays(TODAY, -3);
      m.set(low, 800);
      const r = estimateTdee(base({ kcalByDay: m, flags: new Map([[low, 'full' as const]]) }));
      expect(r.kind === 'adaptive' && r.days).toBe(21);
      expect(r.kind === 'adaptive' && r.avgIntake).toBe(Math.round((2500 * 20 + 800) / 21));
    });
    it('skipped days stay out of TDEE', () => {
      const m = intake(21, 2500);
      const d = addDays(TODAY, -2);
      const r = estimateTdee(base({ kcalByDay: m, flags: new Map([[d, 'skipped' as const]]) }));
      expect(r.kind === 'adaptive' && r.days).toBe(20);
    });
  });

  describe('creatine', () => {
    it('subtracts the expected water gain so it is not read as a surplus', () => {
      const since = addDays(TODAY, -14);
      // Real tissue weight stable; creatine adds water ramping up from `since`.
      const raw = weights(21, 80, 0).map((w) => ({ ...w, weight_kg: w.weight_kg + creatineWaterKg(w.date, since) }));
      const without = estimateTdee(base({ weights: raw }));
      const withAdj = estimateTdee(base({ weights: raw, creatineSince: since }));
      expect(without.kind === 'adaptive' && without.kcal).toBeLessThan(2350);
      expect(withAdj.kind === 'adaptive' && withAdj.kcal).toBe(2500);
    });
    it('ramps 0 -> 1.5 kg over 4 weeks', () => {
      expect(creatineWaterKg('2026-11-01', '2026-11-10')).toBe(0);
      expect(creatineWaterKg('2026-11-10', '2026-11-10')).toBe(0);
      expect(creatineWaterKg('2026-11-24', '2026-11-10')).toBeCloseTo(0.75);
      expect(creatineWaterKg('2026-12-31', '2026-11-10')).toBe(1.5);
      expect(creatineWaterKg('2026-12-31', null)).toBe(0);
    });
  });

  it('implausible results are rejected', () => {
    const r = estimateTdee(base({ kcalByDay: intake(21, 1200), weights: weights(21, 100, -1) }));
    expect(r).toMatchObject({ kind: 'insufficient', reason: 'implausible' });
  });
});

describe('maintenanceFrom / formatMaintenance', () => {
  it('prefers the adaptive estimate', () => {
    const est = estimateTdee(base());
    const m = maintenanceFrom(est, 2300)!;
    expect(m.kind).toBe('adaptive');
    expect(formatMaintenance(m)).toMatch(/^2,500 kcal ± \d+ · based on 21 days$/);
  });
  it('falls back to the formula, labeled Initial estimate', () => {
    const m = maintenanceFrom({ kind: 'insufficient', validDays: 5, weighIns: 2, reason: 'days' }, 2287)!;
    expect(m).toMatchObject({ kind: 'initial', kcal: 2290, validDays: 5, needDays: 14 });
    expect(formatMaintenance(m)).toBe('2,290 kcal · Initial estimate');
  });
  it('null without data or setup', () => {
    expect(maintenanceFrom({ kind: 'insufficient', validDays: 0, weighIns: 0, reason: 'days' }, null)).toBeNull();
  });
});

describe('emaTrend', () => {
  it('smooths spikes', () => {
    const t = emaTrend([
      { date: '2026-11-01', weight_kg: 80 },
      { date: '2026-11-02', weight_kg: 82 },
      { date: '2026-11-03', weight_kg: 80 },
    ]);
    expect(t[1].weight_kg).toBeCloseTo(80.2);
    expect(t[2].weight_kg).toBeLessThan(80.2);
  });
});
