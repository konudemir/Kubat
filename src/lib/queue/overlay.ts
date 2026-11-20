import type { TableName } from '../db-types';
import type { NewQueueOp } from './types';

type WithId = { id: string };

/**
 * Pure: apply pending queue ops for `table` on top of a list of rows.
 * - upsert: replace/insert rows that satisfy `match`; drop rows that no
 *   longer match (e.g. an entry moved to another date).
 * - delete: remove by id.
 * Idempotent: applying the same ops twice gives the same result.
 */
export function applyOps<T extends WithId>(
  rows: readonly T[],
  ops: readonly NewQueueOp[],
  table: TableName,
  match: (row: T) => boolean,
  sort?: (a: T, b: T) => number,
): T[] {
  const byId = new Map<string, T>();
  for (const r of rows) byId.set(r.id, r);
  for (const op of ops) {
    if (op.table !== table) continue;
    if (op.kind === 'delete') {
      for (const id of op.ids) byId.delete(id);
    } else {
      for (const raw of op.rows) {
        const row = raw as unknown as T;
        if (match(row)) byId.set(row.id, { ...(byId.get(row.id) ?? {}), ...row });
        else byId.delete(row.id);
      }
    }
  }
  const out = [...byId.values()];
  if (sort) out.sort(sort);
  return out;
}
