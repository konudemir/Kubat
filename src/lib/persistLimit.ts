/**
 * Keeps the persisted query cache small (pure, tested). Android's
 * AsyncStorage reads each value through a ~2 MB SQLite cursor window, and the
 * whole cache is one value — so it must stay well under that or the cache is
 * lost on the next launch. Long-range queries (Progress "All"/"1Y") are never
 * persisted; if it is still too big, the largest queries are dropped first.
 */
export const PERSIST_LIMIT_CHARS = 1_500_000;
/** Range queries longer than this many days are not kept offline. */
export const MAX_PERSISTED_RANGE_DAYS = 62;

type Dehydrated = { clientState: { queries: { queryKey: readonly unknown[]; state: { data?: unknown } }[]; mutations: unknown[] } } & Record<string, unknown>;

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Should this query be saved for offline use? */
export function shouldPersistQuery(queryKey: readonly unknown[], status: string): boolean {
  if (status !== 'success') return false;
  const i = queryKey.indexOf('range');
  if (i >= 0 && isDay(queryKey[i + 1]) && isDay(queryKey[i + 2])) {
    const days = (Date.parse(queryKey[i + 2] as string) - Date.parse(queryKey[i + 1] as string)) / 86_400_000;
    if (days > MAX_PERSISTED_RANGE_DAYS) return false;
  }
  return true;
}

/** JSON of the client, dropping the largest queries until it fits. */
export function serializeWithLimit(client: Dehydrated, limit = PERSIST_LIMIT_CHARS): string {
  let json = JSON.stringify(client);
  if (json.length <= limit) return json;
  const sized = client.clientState.queries.map((q) => ({ q, size: JSON.stringify(q).length })).sort((a, b) => b.size - a.size);
  const keep = new Set(client.clientState.queries);
  let total = json.length;
  for (const { q, size } of sized) {
    if (total <= limit) break;
    keep.delete(q);
    total -= size;
  }
  json = JSON.stringify({ ...client, clientState: { ...client.clientState, queries: client.clientState.queries.filter((q) => keep.has(q)) } });
  return json;
}
