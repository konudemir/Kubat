/**
 * Blood alcohol estimate in promille (‰ = g alcohol per kg blood), pure + tested.
 * Widmark: peak ‰ = A / (r × W). r = 0.68 men, 0.55 women (Widmark 1932; 0.6 if unknown),
 * elimination β = 0.15 ‰ per hour. Each drink is absorbed evenly over 30 minutes
 * (empty stomach ~30 min; food slows it, so `absorptionMin` can be longer).
 * Only an estimate: real values vary a lot. Never use it to decide whether to drive.
 */
export const ELIMINATION_PER_H = 0.15;
export const ABSORPTION_MIN = 30;
/** Türkiye: 0.5 ‰ for private drivers (0.2 ‰ professional). Most of the EU: 0.5 ‰. */
export const DRIVING_LIMIT = 0.5;

export type Sex = 'male' | 'female' | null;
export const widmarkR = (sex: Sex) => (sex === 'male' ? 0.68 : sex === 'female' ? 0.55 : 0.6);

export type AlcoholDose = { at: number; grams: number };
export type CurvePoint = { t: number; promille: number };

export type PromilleResult = {
  /** Estimate at `now`. */
  now: number;
  peak: number;
  peakAt: number | null;
  /** First time after now when the level is (back) at 0 / under the limit; null = already there. */
  soberAt: number | null;
  underLimitAt: number | null;
  curve: CurvePoint[];
};

const STEP_MIN = 5;

/**
 * Simulates from the first drink (doses from the last 24 h) in 5-minute steps until the
 * level is 0 and every drink has been absorbed. Returns the curve and key times.
 */
export function promille(doses: readonly AlcoholDose[], weightKg: number, sex: Sex, now: number, absorptionMin = ABSORPTION_MIN): PromilleResult {
  const recent = doses.filter((d) => d.grams > 0 && d.at > now - 24 * 3_600_000).sort((a, b) => a.at - b.at);
  const empty: PromilleResult = { now: 0, peak: 0, peakAt: null, soberAt: null, underLimitAt: null, curve: [] };
  if (!recent.length || !(weightKg > 0)) return empty;
  const distribution = widmarkR(sex) * weightKg;
  const step = STEP_MIN * 60_000;
  const absorb = Math.max(1, absorptionMin) * 60_000;
  const start = recent[0].at;
  const lastAbsorbed = recent[recent.length - 1].at + absorb;
  let level = 0;
  let peak = 0;
  let peakAt: number | null = null;
  let atNow = 0;
  let soberAt: number | null = null;
  let underLimitAt: number | null = null;
  const curve: CurvePoint[] = [{ t: start, promille: 0 }];
  for (let t = start + step; ; t += step) {
    // grams absorbed during (t - step, t]
    let grams = 0;
    for (const d of recent) {
      const from = Math.max(d.at, t - step);
      const to = Math.min(d.at + absorb, t);
      if (to > from) grams += d.grams * ((to - from) / absorb);
    }
    level = Math.max(0, level + grams / distribution - ELIMINATION_PER_H * (STEP_MIN / 60));
    curve.push({ t, promille: level });
    if (level > peak) {
      peak = level;
      peakAt = t;
    }
    if (t - step < now && t >= now) atNow = level;
    if (t > now && t > lastAbsorbed) {
      if (underLimitAt === null && level < DRIVING_LIMIT) underLimitAt = t;
      if (level <= 0) {
        soberAt = t;
        break;
      }
    }
    if (t - start > 72 * 3_600_000) break;
  }
  if (now < start) atNow = 0;
  if (now >= curve[curve.length - 1].t) atNow = level;
  const round = (n: number) => Math.round(n * 100) / 100;
  // "Already there" when the estimate now is 0 / under the limit and nothing is still being absorbed.
  const settled = now >= lastAbsorbed;
  return {
    now: round(atNow),
    peak: round(peak),
    peakAt,
    soberAt: settled && atNow <= 0 ? null : soberAt,
    underLimitAt: settled && atNow < DRIVING_LIMIT ? null : underLimitAt,
    curve: curve.map((p) => ({ t: p.t, promille: round(p.promille) })),
  };
}
