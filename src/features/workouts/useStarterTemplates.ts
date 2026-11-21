import { useEffect } from 'react';

import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { seedStarterTemplates } from './api/mutations';
import { useTemplates } from './api/queries';

/**
 * Give every user the default Push / Pull / Legs templates once.
 * Waits for a server fetch of the templates (not just cache) so existing
 * routines are seen; stable ids make repeats on other devices harmless.
 */
export function useStarterTemplates() {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const seededFor = useSettings((s) => s.starterTemplatesFor);
  const q = useTemplates();
  const fetchedFromServer = q.isSuccess && !q.isFetching && q.dataUpdatedAt > 0 && !q.isPlaceholderData;
  useEffect(() => {
    if (!userId || seededFor === userId || !fetchedFromServer || !q.data) return;
    seedStarterTemplates(userId, q.data);
    useSettings.getState().set({ starterTemplatesFor: userId });
  }, [userId, seededFor, fetchedFromServer, q.data]);
}
