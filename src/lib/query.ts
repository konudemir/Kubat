import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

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

/** Persist the query cache so the app shows data offline after a restart. */
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'kubat-query-cache',
  throttleTime: 2000,
  // stays under Android's per-value read limit (see persistLimit.ts)
  serialize: (client) => serializeWithLimit(client as unknown as Parameters<typeof serializeWithLimit>[0]),
});

/** Which queries are saved for offline use (passed to PersistQueryClientProvider). */
export const persistDehydrateOptions = {
  shouldDehydrateQuery: (q: { queryKey: readonly unknown[]; state: { status: string } }) => shouldPersistQuery(q.queryKey, q.state.status),
};

/** Bump to discard persisted caches after incompatible data-shape changes. */
export const QUERY_CACHE_BUSTER = 'v1';
