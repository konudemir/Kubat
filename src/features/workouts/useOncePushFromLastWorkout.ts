import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

import type { SetRow, WorkoutExerciseRow } from '@/lib/db-types';
import { useSession } from '@/lib/session';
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
  const ready = tq.isSuccess && rq.isSuccess && wq.isSuccess && !tq.isFetching && !rq.isFetching && !wq.isFetching;
  useEffect(() => {
    if (!userId || !ready || running) return;
    running = true;
    void (async () => {
      try {
        if ((await AsyncStorage.getItem(KEY)) === userId) return;
        const tpl = (tq.data ?? []).find((x) => /^push( day)?$/i.test(x.name.trim()) && !x.archived_at);
        if (!tpl) return void (await AsyncStorage.setItem(KEY, userId));
        const w = (wq.data ?? []).find((x) => x.template_id === tpl.id) ?? (wq.data ?? []).find((x) => x.name.trim().toLowerCase() === tpl.name.trim().toLowerCase());
        if (!w) return void (await AsyncStorage.setItem(KEY, userId));
        const ex = (await supabase.from('workout_exercises').select('*').eq('workout_id', w.id).order('position')).data as WorkoutExerciseRow[] | null;
        const sets = (await supabase.from('sets').select('*').eq('workout_id', w.id).order('position')).data as SetRow[] | null;
        if (!ex?.length || !sets?.length) return; // try again next launch (offline)
        saveTemplate(tpl, workoutToTemplate(ex, sets), rq.data ?? []);
        await AsyncStorage.setItem(KEY, userId);
      } catch {
        // try again next launch
      } finally {
        running = false;
      }
    })();
  }, [userId, ready, tq.data, rq.data, wq.data]);
}
