import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { newId } from '@/lib/id';
import { zustandStorage } from '@/lib/storage';
import { linkWithNextAt, supersetAt, unlinkAt } from '../logic/superset';
import { switchSlot } from '../logic/alternatives';
import { warmupKg } from '../logic/weightUnit';
import type { WeightUnit } from '@/lib/units';
import type { ActiveExercise, ActiveSet, ActiveWorkout, Exercise, Tracking } from '../types';
import { t } from '@/lib/i18n';

export type RestTimer = { endsAt: number; duration: number; exerciseName: string };

type State = {
  workout: ActiveWorkout | null;
  rest: RestTimer | null;
  start: (opts?: { name?: string; templateId?: string | null; exercises?: ActiveExercise[]; startedAt?: number; durationOverride?: number | null }) => void;
  discard: () => void;
  rename: (name: string) => void;
  setNotes: (notes: string) => void;
  addExercise: (ex: Pick<Exercise, 'id' | 'name'> & { tracking?: Exercise['tracking'] }, restSeconds?: number | null) => void;
  /** Superset this exercise with the next one (joins an existing group). */
  linkWithNext: (id: string) => void;
  /** Take this exercise out of its superset (a group left with one exercise is dissolved). */
  unlinkSuperset: (id: string) => void;
  /** Insert a warm-up set before the first working set. */
  addWarmupSet: (exId: string, unit: WeightUnit) => void;
  /** Load a workout to edit (replaces whatever is in progress). */
  load: (w: ActiveWorkout) => void;
  removeExercise: (id: string) => void;
  moveExercise: (id: string, dir: -1 | 1) => void;
  setExerciseNotes: (id: string, notes: string) => void;
  setExerciseRest: (id: string, seconds: number | null) => void;
  /** Show another alternative in this slot (its own sets are kept while switching). */
  switchExercise: (id: string, to: { id: string; name: string; tracking?: Tracking }) => void;
  addSet: (exId: string) => void;
  removeSet: (exId: string, setId: string) => void;
  updateSet: (exId: string, setId: string, patch: Partial<ActiveSet>) => void;
  /** Toggle done; returns the new done state. */
  toggleDone: (exId: string, setId: string) => boolean;
  startRest: (seconds: number, exerciseName: string) => void;
  adjustRest: (deltaSeconds: number) => void;
  clearRest: () => void;
};

export function newSet(prev?: ActiveSet): ActiveSet {
  return {
    id: newId(),
    weightKg: prev?.weightKg ?? null,
    reps: prev?.reps ?? null,
    durationSec: prev?.durationSec ?? null,
    distanceM: prev?.distanceM ?? null,
    done: false,
    // a set added after a warm-up is a working set
    type: prev && prev.type !== 'warmup' ? prev.type : 'normal',
  };
}

function mapEx(w: ActiveWorkout, id: string, fn: (e: ActiveExercise) => ActiveExercise): ActiveWorkout {
  return { ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) };
}

/** Superset helpers by exercise id (see logic/superset.ts). */
export const linkWithNextIn = (list: ActiveExercise[], id: string) => linkWithNextAt(list, list.findIndex((e) => e.id === id));
export const unlinkIn = (list: ActiveExercise[], id: string) => unlinkAt(list, list.findIndex((e) => e.id === id));
export const supersetInfo = (list: readonly ActiveExercise[], id: string) => supersetAt(list, list.findIndex((e) => e.id === id));

/**
 * In-progress workout. PERSISTED to AsyncStorage on every change so it
 * survives the app being killed / phone restarting.
 */
export const useActiveWorkout = create<State>()(
  persist(
    (set, get) => ({
      workout: null,
      rest: null,
      start: (opts) =>
        set({
          workout: {
            id: newId(),
            name: opts?.name ?? defaultWorkoutName(),
            templateId: opts?.templateId ?? null,
            startedAt: opts?.startedAt ?? Date.now(),
            notes: '',
            exercises: opts?.exercises ?? [],
            durationOverride: opts?.durationOverride ?? null,
          },
          rest: null,
        }),
      discard: () => set({ workout: null, rest: null }),
      rename: (name) => set((s) => (s.workout ? { workout: { ...s.workout, name } } : s)),
      setNotes: (notes) => set((s) => (s.workout ? { workout: { ...s.workout, notes } } : s)),
      addExercise: (ex, restSeconds = null) =>
        set((s) =>
          s.workout
            ? {
                workout: {
                  ...s.workout,
                  exercises: [...s.workout.exercises, { id: newId(), exerciseId: ex.id, name: ex.name, notes: '', restSeconds, tracking: ex.tracking ?? 'weight_reps', supersetId: null, sets: [newSet()] }],
                },
              }
            : s,
        ),
      removeExercise: (id) => set((s) => (s.workout ? { workout: { ...s.workout, exercises: unlinkIn(s.workout.exercises, id).filter((e) => e.id !== id) } } : s)),
      linkWithNext: (id) => set((s) => (s.workout ? { workout: { ...s.workout, exercises: linkWithNextIn(s.workout.exercises, id) } } : s)),
      unlinkSuperset: (id) => set((s) => (s.workout ? { workout: { ...s.workout, exercises: unlinkIn(s.workout.exercises, id) } } : s)),
      addWarmupSet: (exId, unit) =>
        set((s) =>
          s.workout
            ? {
                workout: mapEx(s.workout, exId, (e) => {
                  const firstWork = e.sets.findIndex((x) => x.type !== 'warmup');
                  const at = firstWork < 0 ? e.sets.length : firstWork;
                  const ref = e.sets[at];
                  const w = ref?.weightKg ? warmupKg(ref.weightKg, unit) : null;
                  const warm: ActiveSet = { ...newSet(), type: 'warmup', weightKg: w, reps: ref?.reps ?? null };
                  return { ...e, sets: [...e.sets.slice(0, at), warm, ...e.sets.slice(at)] };
                }),
              }
            : s,
        ),
      load: (w) => set({ workout: w, rest: null }),
      moveExercise: (id, dir) =>
        set((s) => {
          if (!s.workout) return s;
          const list = [...s.workout.exercises];
          const i = list.findIndex((e) => e.id === id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= list.length) return s;
          [list[i], list[j]] = [list[j], list[i]];
          return { workout: { ...s.workout, exercises: list } };
        }),
      setExerciseNotes: (id, notes) => set((s) => (s.workout ? { workout: mapEx(s.workout, id, (e) => ({ ...e, notes })) } : s)),
      setExerciseRest: (id, seconds) => set((s) => (s.workout ? { workout: mapEx(s.workout, id, (e) => ({ ...e, restSeconds: seconds })) } : s)),
      switchExercise: (id, to) => set((s) => (s.workout ? { workout: mapEx(s.workout, id, (e) => switchSlot(e, to, newId)) } : s)),
      addSet: (exId) =>
        set((s) => (s.workout ? { workout: mapEx(s.workout, exId, (e) => ({ ...e, sets: [...e.sets, newSet(e.sets[e.sets.length - 1])] })) } : s)),
      removeSet: (exId, setId) =>
        set((s) => (s.workout ? { workout: mapEx(s.workout, exId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== setId) })) } : s)),
      updateSet: (exId, setId, patch) =>
        set((s) => (s.workout ? { workout: mapEx(s.workout, exId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? { ...x, ...patch } : x)) })) } : s)),
      toggleDone: (exId, setId) => {
        const w = get().workout;
        const cur = w?.exercises.find((e) => e.id === exId)?.sets.find((x) => x.id === setId);
        if (!w || !cur) return false;
        const done = !cur.done;
        get().updateSet(exId, setId, { done, completedAt: done ? Date.now() : undefined });
        return done;
      },
      startRest: (seconds, exerciseName) => set({ rest: seconds > 0 ? { endsAt: Date.now() + seconds * 1000, duration: seconds, exerciseName } : null }),
      adjustRest: (delta) =>
        set((s) => {
          if (!s.rest) return s;
          const endsAt = Math.max(Date.now(), s.rest.endsAt + delta * 1000);
          return { rest: { ...s.rest, endsAt, duration: Math.max(0, s.rest.duration + delta) } };
        }),
      clearRest: () => set({ rest: null }),
    }),
    { name: 'kubat-active-workout', storage: zustandStorage, version: 1 },
  ),
);

export function defaultWorkoutName(d = new Date()): string {
  const h = d.getHours();
  if (h < 11) return t('Morning workout');
  if (h < 15) return t('Midday workout');
  if (h < 19) return t('Afternoon workout');
  return t('Evening workout');
}
