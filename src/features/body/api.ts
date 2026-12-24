/** Body measurement reads/writes (offline queue via src/lib/db.ts). */
import { fetchAll, remove, save, useRows } from '@/lib/db';
import type { BodyMeasurementRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { trimNumber, lengthToDisplay, type LengthUnit } from '@/lib/units';
import { supabase } from '@/lib/supabase';
import { mergeForDate } from './logic/measurements';
import type { MeasureKey } from './types';
import { cmp } from '@/lib/order';

export function useMeasurements() {
  return useRows({
    table: 'body_measurements',
    key: ['all'],
    fetch: () => fetchAll<BodyMeasurementRow>((f, tv) => supabase.from('body_measurements').select('*').order('date').range(f, tv)),
    match: () => true,
    sort: (a, b) => cmp(a.date, b.date) || cmp(a.created_at, b.created_at),
  });
}

/** One row per date: merges into the existing row for that date if present. */
export function saveMeasurements(date: string, values: Partial<Record<MeasureKey, number | null>>, existing: BodyMeasurementRow[], note?: string | null) {
  const same = existing.find((r) => r.date === date);
  const now = new Date().toISOString();
  const merged = mergeForDate(same, values);
  const row: BodyMeasurementRow = {
    id: same?.id ?? newId(),
    user_id: currentUserId() ?? '',
    date,
    waist_cm: merged.waist_cm ?? null,
    chest_cm: merged.chest_cm ?? null,
    hips_cm: merged.hips_cm ?? null,
    arms_cm: merged.arms_cm ?? null,
    thighs_cm: merged.thighs_cm ?? null,
    neck_cm: merged.neck_cm ?? null,
    body_fat_pct: merged.body_fat_pct ?? null,
    note: note === undefined ? (same?.note ?? null) : note,
    created_at: same?.created_at ?? now,
    updated_at: now,
  };
  save('body_measurements', row);
}

export function deleteMeasurement(id: string) {
  remove('body_measurements', id);
}

/** "82.5 cm" / "32.5 in" / "18 %" */
export function formatMeasure(value: number, kind: 'length' | 'percent', unit: LengthUnit, signed = false): string {
  const v = kind === 'length' ? lengthToDisplay(value, unit) : value;
  const s = trimNumber(v, 1);
  return `${signed && v > 0 ? '+' : ''}${s} ${kind === 'length' ? unit : '%'}`;
}
