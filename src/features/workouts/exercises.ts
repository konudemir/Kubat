import { useMemo } from 'react';

import { fetchAll, useRows } from '@/lib/db';
import type { ExerciseRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { ALL_BUILTIN_EXERCISES } from './data';
import { EXERCISES_TR } from './data/tr';
import { currentLang, localeTag, useLang } from '@/lib/i18n';
import { asTracking } from './logic/tracking';
import type { Exercise, Tracking } from './types';
import { queryClient } from '@/lib/query';

/**
 * Bundled exercises. Name, steps, tips and mistakes are getters, so they
 * follow the app language at the moment they are read (Turkish from data/tr).
 */
const BUILTIN: Exercise[] = ALL_BUILTIN_EXERCISES.map((e) => {
  const tr = () => (currentLang() === 'tr' ? EXERCISES_TR[e.id] : undefined);
  return {
    id: e.id,
    get name() {
      return tr()?.name ?? e.name;
    },
    equipment: e.equipment,
    category: e.category,
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
    get instructions() {
      return tr()?.steps ?? e.instructions;
    },
    custom: false,
    tracking: e.tracking ?? 'weight_reps',
    get tips() {
      return tr()?.tips ?? e.tips ?? [];
    },
    get mistakes() {
      return tr()?.mistakes ?? e.mistakes ?? [];
    },
    level: e.level,
  };
});

/** English name of a bundled exercise (search also matches it in Turkish). */
const englishName = (id: string) => ALL_BUILTIN_EXERCISES.find((e) => e.id === id)?.name ?? '';

const BUILTIN_BY_ID = new Map(BUILTIN.map((e) => [e.id, e]));

/** Name to show for a stored row: the bundled exercise in the app language, else the stored name (custom). */
export const exerciseDisplayName = (id: string, stored: string): string => BUILTIN_BY_ID.get(id)?.name ?? stored;

/** Bundled exercise by id (no hooks). */
export const builtinExercise = (id: string): Exercise | undefined => BUILTIN_BY_ID.get(id);

/**
 * How sets of an exercise are logged, outside React: bundled data, else the
 * cached custom exercises, else weight × reps.
 */
export function trackingFor(id: string): Tracking {
  const b = BUILTIN_BY_ID.get(id);
  if (b) return b.tracking;
  const custom = queryClient.getQueryData<ExerciseRow[]>(['exercises', 'all'])?.find((r) => r.id === id);
  return asTracking(custom?.tracking);
}

export function customToExercise(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    name: r.name,
    equipment: r.equipment,
    category: r.category,
    primaryMuscles: r.primary_muscles,
    secondaryMuscles: r.secondary_muscles,
    instructions: r.instructions,
    custom: true,
    tracking: asTracking(r.tracking),
    tips: [],
    mistakes: [],
  };
}

export function useCustomExercises() {
  return useRows({
    table: 'exercises',
    key: ['all'],
    fetch: () => fetchAll<ExerciseRow>((f, tv) => supabase.from('exercises').select('*').order('name').range(f, tv)),
    match: () => true,
    sort: (a, b) => a.name.localeCompare(b.name),
  });
}

/** All exercises (bundled + custom), sorted by name. */
export function useExerciseLibrary(): { list: Exercise[]; byId: Map<string, Exercise>; loading: boolean } {
  const custom = useCustomExercises();
  const lang = useLang();
  return useMemo(() => {
    const loc = localeTag(lang);
    const list = [...BUILTIN, ...(custom.data ?? []).map(customToExercise)].sort((a, b) => a.name.localeCompare(b.name, loc));
    return { list, byId: new Map(list.map((e) => [e.id, e])), loading: custom.isLoading };
  }, [custom.data, custom.isLoading, lang]);
}

export { EQUIPMENT, MUSCLES } from './data/taxonomy';

/** Pure filter used by the library screen. */
export function filterExercises(list: readonly Exercise[], q: string, muscle: string | null, equipment: string | null): Exercise[] {
  const loc = localeTag();
  const query = q.trim().toLocaleLowerCase(loc);
  const has = (s: string) => s.toLocaleLowerCase(loc).includes(query);
  return list.filter(
    (e) =>
      (!query || has(e.name) || (!e.custom && has(englishName(e.id))) || e.primaryMuscles.some((m) => m.includes(query) || has(muscleLabel(m)))) &&
      (!muscle || e.primaryMuscles.includes(muscle) || e.secondaryMuscles.includes(muscle)) &&
      (!equipment || e.equipment === equipment),
  );
}

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

const MUSCLE_TR: Record<string, string> = {
  chest: 'Göğüs',
  shoulders: 'Omuz',
  triceps: 'Arka kol',
  biceps: 'Ön kol (pazu)',
  forearms: 'Ön kol',
  lats: 'Kanat (latissimus)',
  'middle back': 'Orta sırt',
  'lower back': 'Bel',
  traps: 'Trapez',
  abdominals: 'Karın',
  quadriceps: 'Ön bacak',
  hamstrings: 'Arka bacak',
  glutes: 'Kalça',
  calves: 'Baldır',
  adductors: 'İç bacak',
  abductors: 'Dış kalça',
  neck: 'Boyun',
};
const EQUIPMENT_TR: Record<string, string> = {
  barbell: 'Halter',
  dumbbell: 'Dambıl',
  cable: 'Kablo',
  machine: 'Makine',
  'body only': 'Vücut ağırlığı',
  kettlebells: 'Kettlebell',
  bands: 'Direnç bandı',
  'e-z curl bar': 'EZ bar',
  other: 'Diğer',
};

/** Display name of a muscle group key ("middle back" -> "Middle Back" / "Orta sırt"). */
export const muscleLabel = (m: string) => (currentLang() === 'tr' ? (MUSCLE_TR[m] ?? m) : titleCase(m));
/** Display name of an equipment key. */
export const equipmentLabel = (e: string) => (currentLang() === 'tr' ? (EQUIPMENT_TR[e] ?? e) : titleCase(e));
/** "Chest, Shoulders" / "Göğüs, Omuz". */
export const musclesLabel = (list: readonly string[]) => list.map(muscleLabel).join(', ');
