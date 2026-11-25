/** Restore a Kubat export (.json) — pure, tested. */
import { EXPORT_FORMAT, EXPORT_TABLES, type ExportTable } from '@/features/export/logic';

/** Tables restored from a backup, parents before children. Profile/settings, consents, AI usage and legacy runs are not. */
export const IMPORT_TABLES = EXPORT_TABLES.filter((tv) => tv !== 'profiles' && tv !== 'consents' && tv !== 'ai_usage' && tv !== 'runs');
export type ImportTable = (typeof IMPORT_TABLES)[number];

type AnyRow = { id: string } & Record<string, unknown>;
export type Backup = { exportedAt: string; rows: Partial<Record<ImportTable, AnyRow[]>>; total: number };

export type BackupError = 'not-json' | 'not-kubat' | 'newer-version';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseBackup(text: string): Backup | BackupError {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return 'not-json';
  }
  if (!doc || typeof doc !== 'object') return 'not-json';
  const d = doc as { format?: unknown; version?: unknown; exported_at?: unknown; data?: unknown };
  if (d.format !== EXPORT_FORMAT || !d.data || typeof d.data !== 'object') return 'not-kubat';
  if (typeof d.version !== 'number' || d.version > 1) return 'newer-version';
  const data = d.data as Partial<Record<ExportTable, unknown>>;
  const rows: Backup['rows'] = {};
  let total = 0;
  for (const tv of IMPORT_TABLES) {
    const list = Array.isArray(data[tv]) ? (data[tv] as unknown[]) : [];
    // The owner column is set to the signed-in user when saving; rows without a valid id are skipped.
    const clean = list
      .filter((r): r is AnyRow => !!r && typeof r === 'object' && typeof (r as AnyRow).id === 'string' && UUID.test((r as AnyRow).id))
      .map(({ user_id: _u, ...rest }) => rest as AnyRow);
    if (clean.length) {
      rows[tv] = clean;
      total += clean.length;
    }
  }
  return { exportedAt: typeof d.exported_at === 'string' ? d.exported_at : '', rows, total };
}

/** Split rows into groups with identical column sets (a bulk upsert needs the same keys in every row), at most `size` each. */
export function batchesOf<T extends Record<string, unknown>>(rows: readonly T[], size = 500): T[][] {
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    const k = Object.keys(r).sort().join(',');
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const out: T[][] = [];
  for (const g of groups.values()) for (let i = 0; i < g.length; i += size) out.push(g.slice(i, i + size));
  return out;
}
