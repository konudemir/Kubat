import { useEffect } from 'react';
import { AppState } from 'react-native';

import { save } from '@/lib/db';
import { useQueue } from '@/lib/queue/store';
import type { ProfileRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { useSettings, type SettingsState } from '@/lib/settings';
import { profileToBody, profileToCreatine } from './logic';
import { useSession } from '@/lib/session';
import { useRestPrefs } from '@/features/workouts/state/restPrefs';

/**
 * Profile row as the app writes it. `is_premium` is never sent: it's set by
 * hand on the server (a DB trigger also ignores it from app requests).
 */
export type ProfileWrite = Omit<ProfileRow, 'is_premium'>;

/** Build the profiles row from local settings. */
export function settingsToProfile(userId: string, s: SettingsState, exerciseRest: Record<string, number>): ProfileWrite {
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
    water_goal_ml: Math.round(s.waterGoalMl),
    workouts_per_week: Math.round(s.workoutsPerWeek),
    on_target_pct: Math.round(s.onTargetPct),
    water_small_ml: s.waterPresetsMl ? Math.round(s.waterPresetsMl.small) : null,
    water_large_ml: s.waterPresetsMl ? Math.round(s.waterPresetsMl.large) : null,
    default_rest_seconds: Math.round(s.defaultRestSeconds),
    exercise_rest: exerciseRest,
    creatine_setup_done: s.creatine.setupDone,
    creatine_used_before: s.creatine.usedBefore,
    creatine_frequency: s.creatine.frequency,
    creatine_dose_g: s.creatine.doseG,
    creatine_since: s.creatine.since,
    created_at: now,
    updated_at: now,
  };
}

/** Local settings patch from a server `profiles` row (synced fields only). */
export function profileToSettingsPatch(data: ProfileRow, current: SettingsState): Partial<SettingsState> {
  return {
    name: data.display_name || current.name,
    onboardingDone: !!data.onboarding_completed,
    isNewAccount: false,
    body: profileToBody(data),
    units: { weight: data.weight_unit as 'kg' | 'lb', distance: data.distance_unit as 'km' | 'mi', water: data.water_unit as 'ml' | 'floz' },
    theme: data.theme === 'dark' ? 'dark' : 'light',
    targets: { calories: data.calorie_target, protein_g: data.protein_target_g, carbs_g: data.carbs_target_g, fat_g: data.fat_target_g },
    waterGoalMl: data.water_goal_ml,
    workoutsPerWeek: data.workouts_per_week ?? 3,
    onTargetPct: data.on_target_pct ?? 10,
    waterPresetsMl: data.water_small_ml && data.water_large_ml ? { small: data.water_small_ml, large: data.water_large_ml } : null,
    defaultRestSeconds: data.default_rest_seconds,
    creatine: profileToCreatine(data),
  };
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
  } finally {
    applyingRemote = false;
  }
}

/**
 * Keeps local settings and the `profiles` row in sync:
 * - on every launch (and on foreground, at most every 5 min): pull the row and apply it,
 *   unless a local profile change is still waiting to be sent (then local wins and is pushed).
 * - first time per user with no row on the server: push local settings up.
 * - afterwards: push on every change (debounced).
 */
export function useProfileSync() {
  const userId = useSession((s) => s.session?.user.id ?? null);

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
          applyRemote(userId, data);
        } else if (!hydrated) {
          useSettings.getState().set({ hydratedForUser: userId, isNewAccount: true, onboardingDone: false });
          save('profiles', settingsToProfile(userId, useSettings.getState(), useRestPrefs.getState().byExercise) as ProfileRow);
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
        save('profiles', settingsToProfile(userId, useSettings.getState(), useRestPrefs.getState().byExercise) as ProfileRow);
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
