/**
 * Partially logged days (pure, tested).
 * A past day whose intake is above 0 but below the threshold is probably
 * incomplete, so the app asks once: "Was <date> a full day of eating?".
 * - Yes  -> 'full'    (counts everywhere, including the TDEE estimate)
 * - No   -> 'partial' (left out of averages, on-target counts and TDEE)
 * - sheet closed without an answer -> 'skipped' (never asked again;
 *   counts in summaries, but stays out of the TDEE estimate)
 */
import { addDays } from '@/lib/dates';
import { cmp } from '@/lib/order';

export type DayFlagStatus = 'full' | 'partial' | 'skipped';

/** Absolute floor: below 1,000 kcal ... */
export const PARTIAL_KCAL_FLOOR = 1000;
/** ... or below 50 % of maintenance, whichever is lower. */
export const PARTIAL_MAINTENANCE_SHARE = 0.5;
/** Only days this recent are asked about (yesterday back to N days ago). */
export const ASK_LOOKBACK_DAYS = 7;

/** kcal below which a logged day may be partial: min(1000, 50 % of maintenance). */
export function partialThreshold(maintenanceKcal: number | null | undefined): number {
  if (!maintenanceKcal || !(maintenanceKcal > 0)) return PARTIAL_KCAL_FLOOR;
  return Math.min(PARTIAL_KCAL_FLOOR, Math.round(maintenanceKcal * PARTIAL_MAINTENANCE_SHARE));
}

/** Something logged, but less than the threshold. */
export function isBelowThreshold(kcal: number, threshold: number): boolean {
  return kcal > 0 && kcal < threshold;
}

/**
 * Days to ask about: in [today - lookback, today - 1], something logged but
 * below the threshold, and never answered. Oldest first. Today is never asked.
 */
export function daysToAsk(
  kcalByDay: ReadonlyMap<string, number>,
  flags: ReadonlyMap<string, DayFlagStatus>,
  threshold: number,
  today: string,
  lookback = ASK_LOOKBACK_DAYS,
): string[] {
  const from = addDays(today, -lookback);
  const out: string[] = [];
  for (const [day, kcal] of kcalByDay) {
    if (day < from || day >= today) continue;
    if (flags.has(day)) continue;
    if (isBelowThreshold(kcal, threshold)) out.push(day);
  }
  return out.sort();
}

/** Days answered "No, not a full day" — excluded from summaries and TDEE. */
export function partialDays(flags: ReadonlyMap<string, DayFlagStatus>): Set<string> {
  const out = new Set<string>();
  for (const [d, s] of flags) if (s === 'partial') out.add(d);
  return out;
}

/** Copy of a per-day map without the excluded days. */
export function withoutDays<V>(byDay: ReadonlyMap<string, V>, exclude?: ReadonlySet<string> | null): Map<string, V> {
  const out = new Map<string, V>();
  for (const [d, v] of byDay) if (!exclude?.has(d)) out.set(d, v);
  return out;
}

/**
 * Does a day count for the TDEE estimate? Needs food logged and no "No"
 * answer; a day below the threshold counts only when confirmed full.
 */
export function isValidIntakeDay(kcal: number | undefined, status: DayFlagStatus | undefined, threshold: number): boolean {
  if (!kcal || !(kcal > 0)) return false;
  if (status === 'partial' || status === 'skipped') return false;
  if (kcal < threshold) return status === 'full';
  return true;
}

/** Map of flags from rows (latest row per date wins). */
export function flagsByDay(rows: readonly { date: string; status: string; updated_at?: string }[]): Map<string, DayFlagStatus> {
  const sorted = [...rows].sort((a, b) => cmp(a.updated_at ?? '', b.updated_at ?? ''));
  const out = new Map<string, DayFlagStatus>();
  for (const r of sorted) if (r.status === 'full' || r.status === 'partial' || r.status === 'skipped') out.set(r.date.slice(0, 10), r.status);
  return out;
}
