import type { TableName } from '@/lib/db-types';
import { applyOps } from '@/lib/queue/overlay';
import type { NewQueueOp } from '@/lib/queue/types';
import { t, tk, tp } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';

/** Every table that holds the user's data, parents before children. */
export const EXPORT_TABLES = [
  'profiles',
  'exercises',
  'workout_templates',
  'template_exercises',
  'workouts',
  'workout_exercises',
  'sets',
  'foods',
  'saved_meals',
  'saved_meal_items',
  'meal_entries',
  'meal_entry_items',
  'water_logs',
  'weigh_ins',
  'body_measurements',
  'creatine_logs',
  'diet_day_flags',
  'fasts',
  'drink_logs',
  'runs',
  'consents',
  'ai_usage',
] as const satisfies readonly TableName[];

export type ExportTable = (typeof EXPORT_TABLES)[number];
type AnyRow = { id: string } & Record<string, unknown>;

export const EXPORT_FORMAT = 'kubat-export';
export const EXPORT_VERSION = 1;

export type KubatExport = {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exported_at: string;
  app_build: string;
  user_id: string;
  units_note: string;
  counts: Record<ExportTable, number>;
  data: Record<ExportTable, AnyRow[]>;
};

const byCreated = (a: AnyRow, b: AnyRow) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')) || a.id.localeCompare(b.id);

/**
 * Pure: assemble the export document from server rows plus any local
 * changes that haven't synced yet (pending queue ops for this user).
 * Rows of other users are dropped; each table is sorted by created_at.
 */
export function buildExport(opts: {
  userId: string;
  rows: Partial<Record<ExportTable, readonly AnyRow[]>>;
  pending?: readonly (NewQueueOp & { userId?: string })[];
  exportedAt: Date;
  appBuild: string;
}): KubatExport {
  const pending = (opts.pending ?? []).filter((op) => !op.userId || op.userId === opts.userId);
  const mine = (r: AnyRow) => r.user_id === undefined || r.user_id === opts.userId;
  const data = {} as Record<ExportTable, AnyRow[]>;
  const counts = {} as Record<ExportTable, number>;
  for (const tv of EXPORT_TABLES) {
    const merged = applyOps((opts.rows[tv] ?? []).filter(mine), pending, tv, mine, byCreated);
    data[tv] = merged;
    counts[tv] = merged.length;
  }
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exported_at: opts.exportedAt.toISOString(),
    app_build: opts.appBuild,
    user_id: opts.userId,
    units_note: t('All values are metric: kg, cm, meters, ml, seconds, kcal, grams.'),
    counts,
    data,
  };
}

/** "kubat-export-2026-11-21.json" (local date). */
export function exportFileName(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `kubat-export-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export function serializeExport(doc: KubatExport): string {
  return JSON.stringify(doc, null, 2);
}

/** Short human summary: "12 workouts · 340 sets · 85 meals · 30 weigh-ins". */
export function exportSummary(counts: Record<ExportTable, number>): string {
  const parts: [number, string, string][] = [
    [counts.workouts, tk('{n} workout'), tk('{n} workouts')],
    [counts.sets, tk('{n} set'), tk('{n} sets')],
    [counts.workout_templates, tk('{n} template'), tk('{n} templates')],
    [counts.meal_entries, tk('{n} meal'), tk('{n} meals')],
    [counts.foods, tk('{n} food'), tk('{n} foods')],
    [counts.saved_meals, tk('{n} saved meal'), tk('{n} saved meals')],
    [counts.water_logs, tk('{n} water log'), tk('{n} water logs')],
    [counts.weigh_ins, tk('{n} weigh-in'), tk('{n} weigh-ins')],
    [counts.body_measurements, tk('{n} measurement'), tk('{n} measurements')],
    [counts.fasts, tk('{n} fast'), tk('{n} fasts')],
    [counts.drink_logs, tk('{n} drink'), tk('{n} drinks')],
    [counts.runs, tk('{n} run'), tk('{n} runs')],
  ];
  const shown = parts.filter(([n]) => n > 0).map(([n, one, many]) => tp(n, one, many, { n: groupNumber(n) }));
  return shown.length ? shown.join(' · ') : t('No logs yet — only your profile and settings');
}

/** Size in a readable unit: "840 KB". */
export function formatBytes(chars: number): string {
  if (chars < 1024) return `${chars} B`;
  if (chars < 1024 * 1024) return `${Math.round(chars / 1024)} KB`;
  return `${(chars / 1024 / 1024).toFixed(1)} MB`;
}
