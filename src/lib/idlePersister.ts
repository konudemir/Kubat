import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';

type Storage = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<unknown>; removeItem: (k: string) => Promise<unknown> };

/**
 * Saves the offline copy of the query cache when the app is calm (pure except
 * for the injected storage, tested). Writing the whole cache as text takes long
 * enough on a phone to make a slide stutter, so it waits until nothing changed
 * for `quietMs` (at most `maxMs`), and `flush()` writes at once when the app
 * goes to the background. Losing the last seconds is harmless: unsent writes
 * live in the offline queue, everything else is fetched again.
 */
export function createIdlePersister(o: { storage: Storage; key: string; serialize: (c: PersistedClient) => string; quietMs: number; maxMs: number; whenIdle?: (fn: () => void) => void }): Persister & { flush: () => Promise<void> } {
  const whenIdle = o.whenIdle ?? ((fn) => fn());
  let latest: PersistedClient | null = null;
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = async () => {
    if (timer) clearTimeout(timer);
    timer = null;
    const client = latest;
    latest = null;
    if (!client) return;
    try {
      await o.storage.setItem(o.key, o.serialize(client));
    } catch {
      // storage full or unavailable: the next change tries again
    }
  };

  return {
    persistClient: (client) => {
      const now = Date.now();
      if (!latest) since = now;
      latest = client;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => whenIdle(() => void flush()), Math.max(0, Math.min(o.quietMs, since + o.maxMs - now)));
    },
    restoreClient: async () => {
      const text = await o.storage.getItem(o.key);
      return text ? (JSON.parse(text) as PersistedClient) : undefined;
    },
    removeClient: async () => {
      // Sign-out: a save still waiting must not bring the old account's data back.
      if (timer) clearTimeout(timer);
      timer = null;
      latest = null;
      await o.storage.removeItem(o.key);
    },
    flush,
  };
}
