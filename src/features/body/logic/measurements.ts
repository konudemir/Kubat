import type { MeasureKey } from '../types';

export type MeasurementLike = { date: string; created_at?: string } & Partial<Record<MeasureKey, number | string | null>>;

export type MeasureSummary = {
  latest: number;
  latestDate: string;
  /** Change since the previous entry that had this measurement (null if only one). */
  change: number | null;
  /** Chronological values (oldest first). */
  series: { date: string; value: number }[];
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Chronological series of one measurement (entries without it are skipped; one value per date, latest wins). */
export function seriesFor(rows: readonly MeasurementLike[], key: MeasureKey): { date: string; value: number }[] {
  const byDate = new Map<string, { value: number; created: string }>();
  for (const r of rows) {
    const v = num(r[key]);
    if (v === null) continue;
    const prev = byDate.get(r.date);
    if (!prev || (r.created_at ?? '') >= prev.created) byDate.set(r.date, { value: v, created: r.created_at ?? '' });
  }
  return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, { value }]) => ({ date, value }));
}

export function summarize(rows: readonly MeasurementLike[], key: MeasureKey): MeasureSummary | null {
  const series = seriesFor(rows, key);
  if (!series.length) return null;
  const last = series[series.length - 1];
  const prev = series.length > 1 ? series[series.length - 2] : null;
  return { latest: last.value, latestDate: last.date, change: prev ? Math.round((last.value - prev.value) * 100) / 100 : null, series };
}

/**
 * Merge new values into the row for `date` (one row per date). Values that
 * are undefined keep the existing value; null clears it.
 */
export function mergeForDate<T extends MeasurementLike>(existing: T | undefined, values: Partial<Record<MeasureKey, number | null>>): Partial<Record<MeasureKey, number | null>> {
  const out: Partial<Record<MeasureKey, number | null>> = {};
  const keys: MeasureKey[] = ['waist_cm', 'chest_cm', 'hips_cm', 'arms_cm', 'thighs_cm', 'neck_cm', 'body_fat_pct'];
  for (const k of keys) {
    const v = values[k];
    out[k] = v === undefined ? num(existing?.[k]) : v === null ? null : Math.round(v * 10) / 10;
  }
  return out;
}

/** True when at least one measurement has a value. */
export function hasAnyValue(values: Partial<Record<MeasureKey, number | null>>): boolean {
  return Object.values(values).some((v) => v !== null && v !== undefined);
}
