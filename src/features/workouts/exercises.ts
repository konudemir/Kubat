import { useMemo } from 'react';

import { fetchAll, useRows } from '@/lib/db';
import type { ExerciseRow } from '@/lib/db-types';
import { supabase } from '@/lib/supabase';
import { ALL_BUILTIN_EXERCISES } from './data';
import { EXERCISES_TR } from './data/tr';
import { currentLang, localeTag, useLang, type Lang } from '@/lib/i18n';
import { asTracking } from './logic/tracking';
import { defaultWeightUnit } from './logic/weightUnit';
import { useRestPrefs } from './state/restPrefs';
import type { Exercise, Tracking } from './types';
import { queryClient } from '@/lib/query';
import type { WeightUnit } from '@/lib/units';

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
const ENGLISH_NAMES = new Map(ALL_BUILTIN_EXERCISES.map((e) => [e.id, e.name]));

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

/** Unit an exercise's weights are shown in, outside React (`useUnitOf` in components). */
export function weightUnitFor(id: string, app: WeightUnit): WeightUnit {
  const ex = BUILTIN_BY_ID.get(id) ?? queryClient.getQueryData<ExerciseRow[]>(['exercises', 'all'])?.find((r) => r.id === id);
  return useRestPrefs.getState().unitByExercise[id] ?? defaultWeightUnit(ex, app);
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

type Library = { list: Exercise[]; byId: Map<string, Exercise> };
let cached: (Library & { custom: ExerciseRow[] | undefined; lang: Lang }) | null = null;

/**
 * Bundled + custom exercises sorted by name. Sorting names in the phone's
 * language is slow and many components on one screen ask for the library, so it
 * is built once and shared until the custom exercises or the language change.
 */
export function exerciseLibrary(custom: ExerciseRow[] | undefined, lang: Lang): Library {
  if (cached && cached.custom === custom && cached.lang === lang) return cached;
  const { compare } = new Intl.Collator(localeTag(lang));
  const named = [...BUILTIN, ...(custom ?? []).map(customToExercise)].map((e) => ({ e, name: e.name }));
  const list = named.sort((a, b) => compare(a.name, b.name)).map((x) => x.e);
  cached = { list, byId: new Map(list.map((e) => [e.id, e])), custom, lang };
  return cached;
}

/** All exercises (bundled + custom), sorted by name. */
export function useExerciseLibrary(): { list: Exercise[]; byId: Map<string, Exercise>; loading: boolean } {
  const custom = useCustomExercises();
  const lang = useLang();
  const { list, byId } = exerciseLibrary(custom.data, lang);
  return { list, byId, loading: custom.isLoading };
}

export { EQUIPMENT, MUSCLES } from './data/taxonomy';

const searchText = new WeakMap<Exercise, { lang: Lang; text: string }>();

/** Everything a search matches for one exercise (names, primary muscles), lower-cased once per language. */
function searchTextOf(e: Exercise, lang: Lang, loc: string): string {
  const hit = searchText.get(e);
  if (hit?.lang === lang) return hit.text;
  const parts = [e.name, e.custom ? '' : (ENGLISH_NAMES.get(e.id) ?? ''), ...e.primaryMuscles.flatMap((m) => [m, muscleLabel(m)])];
  const text = parts.join('\n').toLocaleLowerCase(loc);
  searchText.set(e, { lang, text: `${text}\n${e.primaryMuscles.join('\n')}` });
  return searchText.get(e)!.text;
}

/** Pure filter used by the library screen. */
export function filterExercises(list: readonly Exercise[], q: string, muscle: string | null, equipment: string | null): Exercise[] {
  const lang = currentLang();
  const loc = localeTag();
  const query = q.trim().toLocaleLowerCase(loc);
  return list.filter(
    (e) =>
      (!query || searchTextOf(e, lang, loc).includes(query)) &&
      (!muscle || e.primaryMuscles.includes(muscle) || e.secondaryMuscles.includes(muscle)) &&
      (!equipment || e.equipment === equipment),
  );
}

export const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

const MUSCLE_TR: Record<string, string> = {
  chest: 'Göğüs',
  shoulders: 'Omuz',
  triceps: 'Arka kol',
  biceps: 'Pazu',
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
  'body only': 'Ekipmansız',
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
