import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { createIdlePersister } from './idlePersister';
import { serializeWithLimit, shouldPersistQuery } from './persistLimit';

/**
 * TanStack Query client. networkMode 'always' because our queryFns fall back
 * to cached data + pending local writes when offline (see src/lib/db.ts).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'always',
      staleTime: 30_000,
      gcTime: 1000 * 60 * 60 * 24 * 7, // keep a week for offline use
      retry: 1,
    },
    mutations: { networkMode: 'always' },
  },
});

/** Persist the query cache so the app shows data offline after a restart (written when the app is calm). */
export const queryPersister = createIdlePersister({
  storage: AsyncStorage,
  key: 'kubat-query-cache',
  quietMs: 3000,
  maxMs: 20_000,
  whenIdle: (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 2000 }) : fn()),
  // stays under Android's per-value read limit (see persistLimit.ts)
  serialize: (client) => serializeWithLimit(client as unknown as Parameters<typeof serializeWithLimit>[0]),
});

AppState.addEventListener('change', (s) => {
  if (s !== 'active') void queryPersister.flush();
});

/** Which queries are saved for offline use (passed to PersistQueryClientProvider). */
export const persistDehydrateOptions = {
  shouldDehydrateQuery: (q: { queryKey: readonly unknown[]; state: { status: string } }) => shouldPersistQuery(q.queryKey, q.state.status),
};

/** Bump to discard persisted caches after incompatible data-shape changes. v2: machine weights converted lb → kg on the server. */
export const QUERY_CACHE_BUSTER = 'v2';
