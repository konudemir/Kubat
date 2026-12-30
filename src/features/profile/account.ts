import { useIsRestoring } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useActiveWorkout } from '@/features/workouts/state/active';
import { useRestPrefs } from '@/features/workouts/state/restPrefs';
import { useMealDraft } from '@/features/diet/state/draft';
import { useOnboarding } from '@/features/onboarding/state';
import { ownerDecision, useLocalOwner } from '@/lib/localOwner';
import { queryClient, queryPersister } from '@/lib/query';
import { useQueue } from '@/lib/queue/store';
import { flushQueue } from '@/lib/queue/sync';
import { useSettings } from '@/lib/settings';
import { cancelAllReminders } from '@/features/reminders/sync';
import { cancelFastGoal } from '@/features/fasting/api';
import { clearCrashLog } from '@/lib/crash';
import { useStepCounts } from '@/features/steps/store';
import { clearWidget } from '@/features/widget/sync';
import { supabase } from '@/lib/supabase';

/**
 * Clear ALL local per-user state: query cache (memory + persisted), offline
 * queue (pending + rejected), in-progress workout, drafts, onboarding
 * answers, per-exercise rest and every synced setting. Device-only preferences
 * (theme, units, clipboard permission) are kept.
 */
export async function clearLocal() {
  await queryClient.cancelQueries();
  queryClient.clear();
  await queryPersister.removeClient();
  useQueue.getState().clearAll();
  useActiveWorkout.getState().discard();
  useMealDraft.getState().reset('', 'breakfast');
  useOnboarding.setState(useOnboarding.getInitialState());
  useRestPrefs.setState({ byExercise: {}, altsByExercise: {}, unitByExercise: {} });
  const { theme, units, clipboardAccess } = useSettings.getState();
  useSettings.getState().reset();
  useSettings.getState().set({ theme, units, clipboardAccess });
  useLocalOwner.setState({ owner: null });
  await cancelAllReminders();
  await cancelFastGoal();
  useStepCounts.setState({ byDay: {}, problem: false });
  await clearCrashLog();
  await clearWidget();
}

export async function signOutEverywhere() {
  await flushQueue().catch(() => {});
  await supabase.auth.signOut();
  await clearLocal();
}

/** Delete every row this user owns (server RPC) and clear local data. Keeps the login. */
export async function deleteAllMyData() {
  useQueue.getState().clearAll();
  const { error } = await supabase.rpc('delete_my_data');
  if (error) throw new Error(error.message);
  await clearLocal();
}

/**
 * Root-layout gate: returns true once the local data on this device belongs to
 * `userId`. If another account's data is stored here (different person signed
 * in on the same phone), it is wiped first, so cached rows or queued writes
 * can never be shown to, or replayed into, another account.
 */
export function useLocalDataGuard(userId: string | null): boolean {
  const restoring = useIsRestoring();
  const owner = useLocalOwner((s) => s.owner);
  const [hydrated, setHydrated] = useState(() => useLocalOwner.persist.hasHydrated() && useSettings.persist.hasHydrated() && useQueue.persist.hasHydrated());
  useEffect(() => {
    if (hydrated) return;
    const check = () => setHydrated(useLocalOwner.persist.hasHydrated() && useSettings.persist.hasHydrated() && useQueue.persist.hasHydrated());
    const unsubs = [useLocalOwner, useSettings, useQueue].map((s) => s.persist.onFinishHydration(check));
    check();
    // Never block launch on a storage error: after 3 s go on with what was read.
    const tv = setTimeout(() => setHydrated(true), 3000);
    return () => {
      clearTimeout(tv);
      unsubs.forEach((u) => u());
    };
  }, [hydrated]);

  useEffect(() => {
    if (!userId || !hydrated || restoring) return;
    const decision = ownerDecision(userId, owner, useSettings.getState().hydratedForUser);
    if (decision === 'adopt') useLocalOwner.setState({ owner: userId });
    if (decision === 'wipe') void clearLocal().then(() => useLocalOwner.setState({ owner: userId }));
  }, [userId, owner, hydrated, restoring]);

  return !userId || (hydrated && !restoring && owner === userId);
}
