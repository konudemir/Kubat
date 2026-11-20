import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { newId } from '@/lib/id';
import { zustandStorage } from '@/lib/storage';
import type { ActiveExercise, ActiveSet, ActiveWorkout, Exercise } from '../types';

export type RestTimer = { endsAt: number; duration: number; exerciseName: string };

type State = {
  workout: ActiveWorkout | null;
  rest: RestTimer | null;
  start: (opts?: { name?: string; templateId?: string | null; exercises?: ActiveExercise[]; startedAt?: number; durationOverride?: number | null }) => void;
  discard: () => void;
  rename: (name: string) => void;
  setNotes: (notes: string) => void;
  addExercise: (ex: Pick<Exercise, 'id' | 'name'>, restSeconds?: number | null) => void;
  removeExercise: (id: string) => void;
  moveExercise: (id: string, dir: -1 | 1) => void;
  setExerciseNotes: (id: string, notes: string) => void;
  setExerciseRest: (id: string, seconds: number | null) => void;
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
  return { id: newId(), weightKg: prev?.weightKg ?? null, reps: prev?.reps ?? null, done: false, type: 'normal' };
}

function mapEx(w: ActiveWorkout, id: string, fn: (e: ActiveExercise) => ActiveExercise): ActiveWorkout {
  return { ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) };
}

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
                  exercises: [...s.workout.exercises, { id: newId(), exerciseId: ex.id, name: ex.name, notes: '', restSeconds, sets: [newSet()] }],
                },
              }
            : s,
        ),
      removeExercise: (id) => set((s) => (s.workout ? { workout: { ...s.workout, exercises: s.workout.exercises.filter((e) => e.id !== id) } } : s)),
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
  const part = h < 11 ? 'Morning' : h < 15 ? 'Midday' : h < 19 ? 'Afternoon' : 'Evening';
  return `${part} workout`;
}
