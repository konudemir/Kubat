/**
 * Background location task. Imported at the top of app/_layout.tsx so it is
 * defined before anything renders (also when Android relaunches the JS
 * runtime headlessly for the foreground service).
 */
import type { LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { FEATURES } from '@/lib/features';
import { RUN_TASK } from './config';
import { useRunStore } from './state/run';
import { maybeRefreshNotification } from './tracking';

// FEATURES.runs = false: the task is not defined at all (Runs hidden).
if (FEATURES.runs) {
  try {
    TaskManager.defineTask<{ locations: LocationObject[] }>(RUN_TASK, async ({ data, error }) => {
      if (error || !data?.locations?.length) return;
      if (!useRunStore.persist.hasHydrated()) await useRunStore.persist.rehydrate();
      useRunStore.getState().addLocations(data.locations);
      void maybeRefreshNotification();
    });
  } catch {
    // TaskManager unavailable (tests / web)
  }
}
