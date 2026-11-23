import { useEffect } from 'react';
import { AppState } from 'react-native';

import { confirm } from '@/lib/confirm';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { finishWorkout } from './api/mutations';
import { cancelRestDone } from './logic/restNotifications';
import { staleDurationSeconds, staleWorkoutAction } from './logic/stale';
import { useActiveWorkout } from './state/active';

let asking = false;

/** Checks the in-progress workout when the app opens or comes back: older than 6 h = discard (empty) or ask (has sets). */
async function check() {
  if (asking) return;
  const store = useActiveWorkout.getState();
  const w = store.workout;
  const action = staleWorkoutAction(w, Date.now());
  if (!w || action === 'none') return;
  if (action === 'discard') {
    store.discard();
    void cancelRestDone();
    toast.info(t('An empty workout from more than 6 hours ago was discarded'));
    return;
  }
  asking = true;
  try {
    const save = await confirm(t('Unfinished workout'), t('“{name}” was started more than 6 hours ago. Save the sets you completed?', { name: w.name }), t('Save workout'));
    if (save) {
      const units = useSettings.getState().units;
      await finishWorkout({ ...w, durationOverride: staleDurationSeconds(w) }, { weight: units.weight, distance: units.distance });
      useActiveWorkout.getState().discard();
      void cancelRestDone();
      toast.success(t('Workout saved.'));
    } else if (await confirm(t('Discard workout?'), t('All sets in this workout will be lost.'), t('Discard'))) {
      useActiveWorkout.getState().discard();
      void cancelRestDone();
    }
  } catch {
    toast.error(t('Couldn’t save the workout. Try again.'));
  } finally {
    asking = false;
  }
}

/** Mounted in the tab layout (signed in). Renders nothing. */
export function StaleWorkoutHost() {
  useEffect(() => {
    const first = setTimeout(() => void check(), 1200);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void check();
    });
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, []);
  return null;
}
