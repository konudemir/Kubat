import { useEffect } from 'react';

import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { seedStarterTemplates, upgradeStarterTemplates } from './api/mutations';
import { useTemplateExercises, useTemplates } from './api/queries';
import { STARTER_VERSION } from './logic/starterTemplates';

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
    useSettings.getState().set({ starterTemplatesFor: userId, starterTemplatesVersion: `${userId}:${STARTER_VERSION}` });
  }, [userId, seededFor, fetchedFromServer, q.data]);

  // Accounts that already had the starters get the new contents once.
  const upgradedTo = useSettings((s) => s.starterTemplatesVersion);
  const ex = useTemplateExercises();
  const exFetched = ex.isSuccess && !ex.isFetching && ex.dataUpdatedAt > 0;
  useEffect(() => {
    const tag = userId ? `${userId}:${STARTER_VERSION}` : null;
    if (!userId || seededFor !== userId || upgradedTo === tag || !fetchedFromServer || !exFetched || !q.data || !ex.data) return;
    upgradeStarterTemplates(userId, q.data, ex.data);
    useSettings.getState().set({ starterTemplatesVersion: tag });
  }, [userId, seededFor, upgradedTo, fetchedFromServer, exFetched, q.data, ex.data]);
}
