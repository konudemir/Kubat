import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

import type { SetRow, WorkoutExerciseRow } from '@/lib/db-types';
import type { TemplateExerciseRow, TemplateRow, WorkoutRow } from '@/lib/db-types';
import { queryClient } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { STARTER_VERSION } from './logic/starterTemplates';
import { supabase } from '@/lib/supabase';
import { saveTemplate, workoutToTemplate } from './api/mutations';
import { useTemplateExercises, useTemplates, useWorkouts } from './api/queries';

/**
 * ONE-TIME (owner's request, 2026-11-25): make the "Push" template match the
 * latest workout done from it. Runs once per device+account, then never again.
 * Safe to delete after this build has run on the phone.
 */
const KEY = 'kubat-once-push-sync-2026-11-25';
let running = false;

export function useOncePushFromLastWorkout() {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const tq = useTemplates();
  const rq = useTemplateExercises();
  const wq = useWorkouts();
  // wait until the starter-template upgrade (useStarterTemplates) is done, so we write on top of it
  const upgraded = useSettings((s) => !!userId && s.starterTemplatesVersion === `${userId}:${STARTER_VERSION}`);
  const ready = upgraded && tq.isSuccess && rq.isSuccess && wq.isSuccess && !tq.isFetching && !rq.isFetching && !wq.isFetching;
  useEffect(() => {
    if (!userId || !ready || running) return;
    running = true;
    void (async () => {
      try {
        if ((await AsyncStorage.getItem(KEY)) === userId) return;
        // fresh caches (include the starter upgrade's writes)
        const templates = queryClient.getQueryData<TemplateRow[]>(['workout_templates', 'all']) ?? [];
        const tplRows = queryClient.getQueryData<TemplateExerciseRow[]>(['template_exercises', 'all']) ?? [];
        const workouts = queryClient.getQueryData<WorkoutRow[]>(['workouts', 'all']) ?? [];
        const tpl = templates.find((x) => /^push( day)?$/i.test(x.name.trim()) && !x.archived_at);
        if (!tpl) return void (await AsyncStorage.setItem(KEY, userId));
        const w = workouts.find((x) => x.template_id === tpl.id) ?? workouts.find((x) => x.name.trim().toLowerCase() === tpl.name.trim().toLowerCase());
        if (!w) return void (await AsyncStorage.setItem(KEY, userId));
        const ex = (await supabase.from('workout_exercises').select('*').eq('workout_id', w.id).order('position')).data as WorkoutExerciseRow[] | null;
        const sets = (await supabase.from('sets').select('*').eq('workout_id', w.id).order('position')).data as SetRow[] | null;
        if (!ex?.length || !sets?.length) return; // try again next launch (offline)
        saveTemplate(tpl, workoutToTemplate(ex, sets), tplRows);
        await AsyncStorage.setItem(KEY, userId);
      } catch {
        // try again next launch
      } finally {
        running = false;
      }
    })();
  }, [userId, ready]);
}
