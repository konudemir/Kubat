/**
 * Adaptive maintenance (TDEE) estimate — pure, tested.
 *
 * TDEE = average daily intake − (change in TREND weight × 7700 kcal/kg) ÷ days
 *
 * - Window: the last 21 days ending yesterday (today is still being logged).
 *   If it holds fewer than 14 valid intake days it grows up to 28 days.
 * - Valid days: food logged, not answered "not a full day", and below the
 *   partial threshold only when confirmed full (diet/logic/dayFlags.ts).
 * - Trend weight: least-squares line through every weigh-in in the window
 *   (plus today's morning weigh-in). Its slope is the rate of change — never
 *   two raw weigh-ins. The slope's standard error feeds the ± range.
 * - Creatine: for 4 weeks after the start date the expected water gain
 *   (≈1.5 kg, ramping up linearly) is subtracted from those weigh-ins, so
 *   water isn't counted as fat/tissue.
 * - Before 14 valid days (or too few weigh-ins) there is no adaptive
 *   estimate: callers fall back to Mifflin-St Jeor × activity ("Initial estimate").
 */
import { KCAL_PER_KG } from '@/features/onboarding/logic/plan';
import { isValidIntakeDay, type DayFlagStatus } from '@/features/diet/logic/dayFlags';
import { addDays, daysBetween } from '@/lib/dates';
import { groupNumber } from '@/lib/units';
import { t } from '@/lib/i18n';
import { cmp } from '@/lib/order';

export const TDEE_WINDOW_DAYS = 21;
export const MIN_VALID_DAYS = 14;
export const MAX_WINDOW_DAYS = 28;
/** Weigh-ins needed in the window, and how many days they must span. */
export const MIN_WEIGH_INS = 4;
export const MIN_WEIGH_SPAN_DAYS = 7;
/** Expected creatine water gain (kg) and the days it takes to appear. */
export const CREATINE_WATER_KG = 1.5;
export const CREATINE_RAMP_DAYS = 28;
/** Anything outside this range is treated as bad data (no estimate). */
export const TDEE_MIN = 1000;
export const TDEE_MAX = 6000;

export type Regression = { slope: number; intercept: number; seSlope: number; n: number };

/** Ordinary least squares y = intercept + slope·x (null with < 3 points or no x spread). */
export function linearRegression(points: readonly { x: number; y: number }[]): Regression | null {
  const n = points.length;
  if (n < 3) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const sse = points.reduce((s, p) => s + (p.y - (intercept + slope * p.x)) ** 2, 0);
  const seSlope = Math.sqrt(sse / (n - 2) / sxx);
  return { slope, intercept, seSlope, n };
}

/** Water (kg) creatine is expected to have added on `day`: 0 before the start, ramping to the full gain over 4 weeks. */
export function creatineWaterKg(day: string, since: string | null | undefined, gainKg = CREATINE_WATER_KG, rampDays = CREATINE_RAMP_DAYS): number {
  if (!since || day < since) return 0;
  const d = daysBetween(since, day);
  return gainKg * Math.min(1, d / rampDays);
}

/** Exponential moving average of daily weights (smoothing factor alpha per day). */
export function emaTrend(weights: readonly { date: string; weight_kg: number }[], alpha = 0.1): { date: string; weight_kg: number }[] {
  const sorted = [...weights].sort((a, b) => cmp(a.date, b.date));
  const out: { date: string; weight_kg: number }[] = [];
  let prev: { date: string; v: number } | null = null;
  for (const w of sorted) {
    let v = w.weight_kg;
    if (prev) {
      // gaps: decay as if the missing days had no new information
      const gap = Math.max(1, daysBetween(prev.date, w.date));
      const a = 1 - (1 - alpha) ** gap;
      v = prev.v + a * (w.weight_kg - prev.v);
    }
    prev = { date: w.date, v };
    out.push({ date: w.date, weight_kg: Math.round(v * 100) / 100 });
  }
  return out;
}

export type TdeeInput = {
  /** kcal logged per day */
  kcalByDay: ReadonlyMap<string, number>;
  /** one weigh-in per day (dailyWeights) */
  weights: readonly { date: string; weight_kg: number }[];
  flags: ReadonlyMap<string, DayFlagStatus>;
  /** 'YYYY-MM-DD' — the window ends the day before. */
  today: string;
  /** partial-day threshold (kcal) */
  threshold: number;
  creatineSince?: string | null;
  windowDays?: number;
  minValidDays?: number;
  maxWindowDays?: number;
};

export type AdaptiveTdee = {
  kind: 'adaptive';
  kcal: number;
  plusMinus: number;
  /** valid intake days used */
  days: number;
  start: string;
  end: string;
  avgIntake: number;
  /** trend change over the window (kg, creatine-adjusted) */
  weightChangeKg: number;
  weighIns: number;
};

export type TdeeShortfall = { kind: 'insufficient'; validDays: number; weighIns: number; reason: 'days' | 'weights' | 'implausible' };

const round10 = (n: number) => Math.round(n / 10) * 10;

/** The adaptive estimate, or why there isn't one yet. */
export function estimateTdee(i: TdeeInput): AdaptiveTdee | TdeeShortfall {
  const windowDays = i.windowDays ?? TDEE_WINDOW_DAYS;
  const minValid = i.minValidDays ?? MIN_VALID_DAYS;
  const maxWindow = Math.max(windowDays, i.maxWindowDays ?? MAX_WINDOW_DAYS);
  const end = addDays(i.today, -1);
  const isValid = (d: string) => isValidIntakeDay(i.kcalByDay.get(d), i.flags.get(d), i.threshold);

  // Grow the window (21 → 28 days) until it holds enough valid days.
  let len = windowDays;
  let valid: string[] = [];
  for (; len <= maxWindow; len++) {
    const start = addDays(end, -(len - 1));
    valid = [];
    for (let d = start; d <= end; d = addDays(d, 1)) if (isValid(d)) valid.push(d);
    if (valid.length >= minValid) break;
  }
  len = Math.min(len, maxWindow);
  const start = addDays(end, -(len - 1));

  // Weigh-ins from the window start through this morning (it reflects yesterday's intake).
  const pts = i.weights
    .filter((w) => w.date >= start && w.date <= i.today && w.weight_kg > 0)
    .map((w) => ({ x: daysBetween(start, w.date), y: w.weight_kg - creatineWaterKg(w.date, i.creatineSince) }));

  if (valid.length < minValid) return { kind: 'insufficient', validDays: valid.length, weighIns: pts.length, reason: 'days' };
  const span = pts.length ? Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)) : 0;
  const reg = pts.length >= MIN_WEIGH_INS && span >= MIN_WEIGH_SPAN_DAYS ? linearRegression(pts) : null;
  if (!reg) return { kind: 'insufficient', validDays: valid.length, weighIns: pts.length, reason: 'weights' };

  const intakes = valid.map((d) => i.kcalByDay.get(d) ?? 0);
  const n = intakes.length;
  const avg = intakes.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(intakes.reduce((s, v) => s + (v - avg) ** 2, 0) / Math.max(1, n - 1));
  const kcal = avg - reg.slope * KCAL_PER_KG;
  if (!Number.isFinite(kcal) || kcal < TDEE_MIN || kcal > TDEE_MAX) return { kind: 'insufficient', validDays: n, weighIns: pts.length, reason: 'implausible' };
  const plusMinus = Math.max(50, round10(Math.sqrt((sd / Math.sqrt(n)) ** 2 + (reg.seSlope * KCAL_PER_KG) ** 2)));
  return {
    kind: 'adaptive',
    kcal: round10(kcal),
    plusMinus,
    days: n,
    start,
    end,
    avgIntake: Math.round(avg),
    weightChangeKg: Math.round(reg.slope * len * 100) / 100,
    weighIns: pts.length,
  };
}

export type Maintenance =
  | { kind: 'adaptive'; kcal: number; plusMinus: number; days: number; estimate: AdaptiveTdee }
  | { kind: 'initial'; kcal: number; validDays: number; needDays: number };

/** Adaptive estimate when there's enough data, else the formula ("Initial estimate"), else null. */
export function maintenanceFrom(est: AdaptiveTdee | TdeeShortfall, initialTdee: number | null | undefined, minValidDays = MIN_VALID_DAYS): Maintenance | null {
  if (est.kind === 'adaptive') return { kind: 'adaptive', kcal: est.kcal, plusMinus: est.plusMinus, days: est.days, estimate: est };
  if (initialTdee && initialTdee > 0) return { kind: 'initial', kcal: round10(initialTdee), validDays: est.validDays, needDays: minValidDays };
  return null;
}

/** "2,450 kcal ± 120 · based on 18 days" / "2,300 kcal · Initial estimate". */
export function formatMaintenance(m: Maintenance): string {
  if (m.kind === 'adaptive') return t('{kcal} kcal ± {pm} · based on {n} days', { kcal: groupNumber(m.kcal), pm: m.plusMinus, n: m.days });
  return `${groupNumber(m.kcal)} kcal · ${t('Initial estimate')}`;
}
