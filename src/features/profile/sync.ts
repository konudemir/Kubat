import { useEffect } from 'react';
import { AppState } from 'react-native';

import { save } from '@/lib/db';
import { useQueue } from '@/lib/queue/store';
import type { ProfileRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { useSettings, type SettingsState } from '@/lib/settings';
import { profileToSettingsPatch } from './logic';
import { useSession } from '@/lib/session';
import { useRestPrefs } from '@/features/workouts/state/restPrefs';
import { readAltMap } from '@/features/workouts/logic/alternatives';
import { readUnitMap, type UnitMap } from '@/features/workouts/logic/weightUnit';

/**
 * Profile row as the app writes it. `is_premium` is never sent: it's set by
 * hand on the server (a DB trigger also ignores it from app requests).
 */
export type ProfileWrite = Omit<ProfileRow, 'is_premium'>;

/** Build the profiles row from local settings. */
export function settingsToProfile(userId: string, s: SettingsState, exerciseRest: Record<string, number>, exerciseAlternatives: Record<string, string[]> = {}, exerciseUnits: UnitMap = {}): ProfileWrite {
  const now = new Date().toISOString();
  return {
    id: userId,
    user_id: userId,
    display_name: s.name.trim(),
    onboarding_completed: s.onboardingDone,
    sex: s.body.sex,
    birth_year: s.body.birthYear,
    height_cm: s.body.heightCm === null ? null : Math.round(s.body.heightCm * 10) / 10,
    goal: s.body.goal,
    goal_weight_kg: s.body.goalWeightKg === null ? null : Math.round(s.body.goalWeightKg * 10) / 10,
    goal_pace: s.body.pace,
    activity_level: s.body.activity,
    weight_unit: s.units.weight,
    distance_unit: s.units.distance,
    water_unit: s.units.water,
    theme: s.theme,
    calorie_target: Math.round(s.targets.calories),
    protein_target_g: Math.round(s.targets.protein_g),
    carbs_target_g: Math.round(s.targets.carbs_g),
    fat_target_g: Math.round(s.targets.fat_g),
    macro_plan: s.macroPlan,
    water_goal_ml: Math.round(s.waterGoalMl),
    workouts_per_week: Math.round(s.workoutsPerWeek),
    split_core: s.splitCore,
    core_workouts_per_week: Math.round(s.coreWorkoutsPerWeek),
    on_target_pct: Math.round(s.onTargetPct),
    water_small_ml: s.waterPresetsMl ? Math.round(s.waterPresetsMl.small) : null,
    water_large_ml: s.waterPresetsMl ? Math.round(s.waterPresetsMl.large) : null,
    default_rest_seconds: Math.round(s.defaultRestSeconds),
    exercise_rest: exerciseRest,
    exercise_alternatives: exerciseAlternatives,
    exercise_units: exerciseUnits,
    creatine_setup_done: s.creatine.setupDone,
    creatine_used_before: s.creatine.usedBefore,
    creatine_frequency: s.creatine.frequency,
    creatine_dose_g: s.creatine.doseG,
    creatine_since: s.creatine.since,
    created_at: now,
    updated_at: now,
  };
}

/** Queue the profiles row built from everything stored on this device. */
function pushLocal(userId: string) {
  const p = useRestPrefs.getState();
  save('profiles', settingsToProfile(userId, useSettings.getState(), p.byExercise, p.altsByExercise, p.unitByExercise) as ProfileRow);
}


/** Re-pull at most this often when the app comes back to the foreground. */
const REPULL_MS = 5 * 60 * 1000;

/** True while a server row is being applied (so the change listener doesn't push it straight back). */
let applyingRemote = false;
/** True while a local change waits for its debounced push. */
let pushPending = false;

function hasPendingProfileWrite(userId: string) {
  return pushPending || useQueue.getState().ops.some((o) => o.table === 'profiles' && o.userId === userId);
}

function applyRemote(userId: string, data: ProfileRow) {
  applyingRemote = true;
  try {
    useSettings.getState().set({ ...profileToSettingsPatch(data, useSettings.getState()), hydratedForUser: userId });
    if (data.exercise_rest && typeof data.exercise_rest === 'object' && !Array.isArray(data.exercise_rest)) {
      useRestPrefs.setState({ byExercise: data.exercise_rest as Record<string, number> });
    }
    if (data.exercise_alternatives !== undefined) useRestPrefs.setState({ altsByExercise: readAltMap(data.exercise_alternatives) });
    if (data.exercise_units !== undefined) useRestPrefs.setState({ unitByExercise: readUnitMap(data.exercise_units) });
  } finally {
    applyingRemote = false;
  }
}

/**
 * Keeps local settings and the `profiles` row in sync. Mounted in the ROOT layout
 * (not the tabs), so changes made on screens outside the tabs — onboarding,
 * consent — are pushed too (they used to be lost and setup came back).
 *
 * - on every launch (and on foreground, at most every 5 min): pull the row and apply it,
 *   unless a local profile change is still waiting to be sent (then local wins and is pushed).
 * - first time per user with no row on the server: push local settings up.
 * - afterwards: push on every change (debounced).
 */
/** `ready` = local data belongs to this account (after useLocalDataGuard). */
export function useProfileSync(ready = true) {
  const sessionUser = useSession((s) => s.session?.user.id ?? null);
  const userId = ready ? sessionUser : null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let lastPull = 0;
    let busy = false;
    const pull = async () => {
      if (busy) return;
      busy = true;
      lastPull = Date.now();
      try {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
        if (cancelled || error) return;
        const hydrated = useSettings.getState().hydratedForUser === userId;
        if (data) {
          if (hydrated && hasPendingProfileWrite(userId)) return;
          const localDone = hydrated && useSettings.getState().onboardingDone;
          applyRemote(userId, data);
          // The server missed the "setup finished" write (e.g. made while it wasn't sent): send local settings up again.
          if (localDone && !data.onboarding_completed) pushLocal(userId);
        } else if (!hydrated) {
          useSettings.getState().set({ hydratedForUser: userId, isNewAccount: true, onboardingDone: false });
          pushLocal(userId);
        }
      } finally {
        busy = false;
      }
    };
    pull();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - lastPull > REPULL_MS) pull();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const push = () => {
      if (applyingRemote) return;
      if (timer) clearTimeout(timer);
      pushPending = true;
      timer = setTimeout(() => {
        pushPending = false;
        if (useSettings.getState().hydratedForUser !== userId) return;
        pushLocal(userId);
      }, 1500);
    };
    const unsub1 = useSettings.subscribe((s, prev) => {
      if (s.hydratedForUser === prev.hydratedForUser) push();
    });
    const unsub2 = useRestPrefs.subscribe(push);
    return () => {
      unsub1();
      unsub2();
      if (timer) clearTimeout(timer);
      pushPending = false;
    };
  }, [userId]);
}
