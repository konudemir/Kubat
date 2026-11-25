import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';

import { isSupabaseConfigured } from '../env';
import { queryClient } from '../query';
import { supabase } from '../supabase';
import type { TableName } from '../db-types';
import { isNetworkErrorLike, SyncError } from './errors';
import { stripDroppedColumns } from './sanitize';
import { useQueue } from './store';
import type { QueueOp } from './types';

const MAX_ATTEMPTS = 4;

async function send(op: QueueOp): Promise<void> {
  // The typed client can't express a dynamic table name; rows were built from
  // typed Row<T> objects in src/lib/db.ts.
  const from = supabase.from(op.table as never) as unknown as {
    upsert: (rows: unknown[], o: { onConflict: string }) => PromiseLike<{ error: { message: string; code?: string } | null }>;
    delete: () => { in: (col: string, ids: string[]) => PromiseLike<{ error: { message: string; code?: string } | null }> };
  };
  const { error } =
    op.kind === 'upsert'
      ? await from.upsert(stripDroppedColumns(op.table, op.rows), { onConflict: 'id' })
      : await from.delete().in('id', op.ids);
  if (error) {
    throw new SyncError(error.message ?? String(error), isNetworkErrorLike(error), error.code);
  }
}

let flushing: Promise<void> | null = null;

/** Push pending writes to Supabase (FIFO). Safe to call often. */
export function flushQueue(): Promise<void> {
  if (!flushing) flushing = doFlush().finally(() => (flushing = null));
  return flushing;
}

async function doFlush() {
  if (!isSupabaseConfigured) return;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;
  const touched = new Set<TableName>();
  for (;;) {
    const op = useQueue.getState().ops[0];
    if (!op) break;
    if (op.userId !== userId) {
      // Written by a different account on this device — can never succeed.
      useQueue.getState().moveToFailed(op.id);
      continue;
    }
    try {
      await send(op);
      useQueue.getState().removeHead(op.id);
      touched.add(op.table);
    } catch (e) {
      const err = e instanceof SyncError ? e : new SyncError(String(e), isNetworkErrorLike(e as Error));
      if (err.network) break; // offline: try again later
      useQueue.getState().markAttempt(op.id, err.message);
      if (op.attempts + 1 >= MAX_ATTEMPTS) {
        // SyncIssueBanner shows it until the user retries or dismisses it.
        useQueue.getState().moveToFailed(op.id);
        continue;
      }
      break;
    }
  }
  if (touched.size) {
    useQueue.getState().setLastSync(Date.now());
    for (const tv of touched) void queryClient.invalidateQueries({ queryKey: [tv] });
  }
}

let started = false;

/** Start background sync triggers: connectivity, foreground, interval. */
export function startSyncLoop() {
  if (started) return;
  started = true;
  NetInfo.addEventListener((s) => {
    if (s.isConnected) void flushQueue();
  });
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void flushQueue();
  });
  setInterval(() => {
    if (useQueue.getState().ops.length) void flushQueue();
  }, 20_000);
  void flushQueue();
}
