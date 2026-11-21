/**
 * Data access helpers — the ONLY way features read/write Supabase tables.
 *
 * Writes:  save(table, rows) / remove(table, ids)
 *   -> queued locally (persisted), applied optimistically to the query
 *      cache, then flushed to Supabase in the background. Never blocks UI.
 * Reads:   useRows({ table, key, fetch, match, sort })
 *   -> TanStack Query keyed [table, ...key]. Server rows + pending local
 *      writes overlaid. Offline: falls back to the cached copy.
 *
 * Rows must be FULL rows (all NOT NULL columns) because writes are upserts.
 */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import type { Row, TableName } from './db-types';
import { applyOps } from './queue/overlay';
import { isNetworkErrorLike } from './queue/errors';
import { useQueue } from './queue/store';
import { flushQueue } from './queue/sync';
import type { NewQueueOp } from './queue/types';
import { queryClient } from './query';
import { currentUserId } from './session';

type AnyRow = { id: string };
type QueryMeta<T> = { match?: (r: T) => boolean; sort?: (a: T, b: T) => number };

function applyToCache(op: NewQueueOp) {
  for (const q of queryClient.getQueryCache().findAll({ queryKey: [op.table] })) {
    const meta = (q.meta ?? {}) as QueryMeta<AnyRow>;
    const data = q.state.data;
    if (!meta.match || !Array.isArray(data)) continue;
    queryClient.setQueryData(q.queryKey, applyOps(data as AnyRow[], [op], op.table, meta.match, meta.sort));
  }
}

function enqueue(op: NewQueueOp) {
  const userId = currentUserId();
  if (!userId) throw new Error('Not signed in');
  useQueue.getState().push(op, userId);
  applyToCache(op);
  void flushQueue();
}

/** Stamp a full row for writing (adds user_id + timestamps). */
export function stamp<T extends AnyRow>(row: T): T & { user_id: string; updated_at: string } {
  const now = new Date().toISOString();
  const userId = currentUserId() ?? '';
  return { created_at: now, ...row, user_id: userId, updated_at: now };
}

/** Insert or update full rows (offline-safe). */
export function save<T extends TableName>(table: T, rows: Row<T>[] | Row<T>) {
  const list = (Array.isArray(rows) ? rows : [rows]).map((r) => stamp(r as Row<T> & AnyRow));
  if (!list.length) return;
  enqueue({ kind: 'upsert', table, rows: list as unknown as ({ id: string } & Record<string, unknown>)[] });
}

/** Delete rows by id (offline-safe). Children cascade on the server. */
export function remove(table: TableName, ids: string[] | string) {
  const list = Array.isArray(ids) ? ids : [ids];
  if (!list.length) return;
  enqueue({ kind: 'delete', table, ids: list });
}

/** Postgrest result shape we care about. */
type Res<T> = { data: T[] | null; error: { message: string; code?: string } | null };

/** Page through a query (PostgREST caps responses at 1000 rows). */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Res<T>>, pageSize = 1000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) throw Object.assign(new Error(error.message), { code: error.code });
    out.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return out;
}

export type UseRowsOptions<T extends TableName> = {
  table: T;
  /** Extra key parts, e.g. ['day', '2026-11-20']. */
  key?: readonly unknown[];
  /** Server fetch (already filtered by the same rule as `match`). */
  fetch: () => Promise<Row<T>[]>;
  /** Client-side version of the filter, used to overlay pending writes. */
  match: (row: Row<T>) => boolean;
  sort?: (a: Row<T>, b: Row<T>) => number;
  enabled?: boolean;
};

export function useRows<T extends TableName>(opts: UseRowsOptions<T>): UseQueryResult<Row<T>[]> {
  const queryKey = [opts.table, ...(opts.key ?? [])];
  return useQuery({
    queryKey,
    enabled: opts.enabled ?? true,
    meta: { match: opts.match, sort: opts.sort } as Record<string, unknown>,
    queryFn: async () => {
      let base: Row<T>[];
      try {
        base = await opts.fetch();
      } catch (e) {
        if (!isNetworkErrorLike(e as Error)) throw e;
        base = (queryClient.getQueryData<Row<T>[]>(queryKey) ?? []) as Row<T>[];
      }
      // Only this account's pending writes (never overlay another user's queued rows).
      const uid = currentUserId();
      const pending = useQueue.getState().ops.filter((op) => op.userId === uid);
      return applyOps(base as (Row<T> & AnyRow)[], pending, opts.table, opts.match as (r: AnyRow) => boolean, opts.sort as never) as Row<T>[];
    },
  });
}

/** Throw on a Supabase error; return data. */
export function unwrap<T>(res: Res<T>): T[] {
  if (res.error) throw Object.assign(new Error(res.error.message), { code: res.error.code });
  return res.data ?? [];
}
