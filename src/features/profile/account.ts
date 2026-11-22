import { useActiveWorkout } from '@/features/workouts/state/active';
import { useRunStore } from '@/features/runs/state/run';
import { stopTracking } from '@/features/runs/tracking';
import { useMealDraft } from '@/features/diet/state/draft';
import { FEATURES } from '@/lib/features';
import { queryClient, queryPersister } from '@/lib/query';
import { useQueue } from '@/lib/queue/store';
import { flushQueue } from '@/lib/queue/sync';
import { EMPTY_BODY, EMPTY_CREATINE, useSettings } from '@/lib/settings';
import { cancelWeighReminder } from '@/features/body/reminder';
import { supabase } from '@/lib/supabase';

/** Clear all local per-user state (cache, queue, drafts). */
async function clearLocal() {
  queryClient.clear();
  await queryPersister.removeClient();
  useQueue.getState().clearAll();
  useActiveWorkout.getState().discard();
  if (FEATURES.runs) await stopTracking().catch(() => {});
  useRunStore.getState().reset();
  useMealDraft.getState().reset('', 'breakfast');
  useSettings.getState().set({
    hydratedForUser: null,
    name: '',
    body: EMPTY_BODY,
    onboardingDone: false,
    isNewAccount: false,
    creatine: EMPTY_CREATINE,
    autoTargetsDay: null,
    weighReminder: { ...useSettings.getState().weighReminder, enabled: false },
  });
  await cancelWeighReminder();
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
