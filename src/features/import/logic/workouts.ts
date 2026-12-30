/**
 * Workouts from other apps' CSV exports (Strong, Hevy) → Kubat rows (pure, tested).
 * Ids are stable (same file imported twice = same rows, no duplicates).
 */
import type { WeightUnit, DistanceUnit } from '@/lib/units';
import { distanceFromDisplay, parseDecimal, weightFromDisplay } from '@/lib/units';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import { csvRecords } from './csv';
import { cmp } from '@/lib/order';
import { equipmentFromName } from '@/features/workouts/logic/weightUnit';
import { strongRow, STRONG_HEAD } from './strong';

export type ImportSource = 'strong' | 'hevy';
export type ImportedSet = { weightKg: number; reps: number; durationSec: number | null; distanceM: number | null; type: 'normal' | 'warmup' | 'drop' | 'failure' };
export type ImportedExercise = { name: string; notes: string; sets: ImportedSet[] };
export type ImportedWorkout = { name: string; startedAt: string; durationSec: number; notes: string; exercises: ImportedExercise[] };

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

/** "2023-01-15 18:30:00", ISO, or Hevy's "26 Nov 2025, 18:03" (local time). Null if unreadable. */
export function parseDateTime(s: string): Date | null {
  const v = s.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(v);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  m = /^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}),? (\d{1,2}):(\d{2})$/.exec(v);
  if (m && MONTHS[m[2].toLowerCase()] !== undefined) return new Date(+m[3], MONTHS[m[2].toLowerCase()], +m[1], +m[4], +m[5]);
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Strong's "1h 5m", "45m", "30s" → seconds. */
export function parseDurationText(s: string): number {
  const v = s.trim();
  if (/^\d+$/.test(v)) return Number(v);
  const part = (re: RegExp) => Number(re.exec(v)?.[1] ?? 0);
  return part(/(\d+)\s*h/) * 3600 + part(/(\d+)\s*m(?!s)/) * 60 + part(/(\d+)\s*s/);
}

const num = (s: string | undefined) => (s ? (parseDecimal(s) ?? 0) : 0);

function setTypeOf(s: string | undefined): ImportedSet['type'] {
  const v = (s ?? '').trim().toLowerCase();
  if (v === 'w' || v.startsWith('warm')) return 'warmup';
  if (v === 'd' || v.startsWith('drop')) return 'drop';
  if (v === 'f' || v.startsWith('fail')) return 'failure';
  return 'normal';
}

export function detectSource(text: string): ImportSource | null {
  const head = text.replace(/^﻿/, '').split(/\r?\n/, 1)[0]?.toLowerCase() ?? '';
  if (head.includes('exercise_title') && head.includes('start_time')) return 'hevy';
  if (STRONG_HEAD.test(head)) return 'strong';
  return null;
}

/**
 * Group CSV rows (one per set) into workouts. Many Strong files don't say the unit: then
 * weights/distances are in `units`. `machineLb` = numbers of these exercises are pounds
 * whatever the file says (typed off a lb stack while Strong was set to kg).
 */
export function parseWorkoutCsv(
  text: string,
  units: { weight: WeightUnit; distance: DistanceUnit },
  machineLb?: (exerciseName: string) => boolean,
): { source: ImportSource; workouts: ImportedWorkout[] } | null {
  const source = detectSource(text);
  if (!source) return null;
  const recs = source === 'strong' ? csvRecords(text).map((r) => strongRow(r, units)).filter((r) => r !== null) : csvRecords(text);
  const byKey = new Map<string, ImportedWorkout>();
  for (const r of recs) {
    const startText = source === 'hevy' ? r['start_time'] : r['date'];
    const start = parseDateTime(startText ?? '');
    const exName = (source === 'hevy' ? r['exercise_title'] : r['exercise name'])?.trim();
    if (!start || !exName) continue;
    const name = (source === 'hevy' ? r['title'] : r['workout name'])?.trim() || 'Workout';
    const key = `${start.toISOString()}|${name}`;
    let w = byKey.get(key);
    if (!w) {
      const end = source === 'hevy' ? parseDateTime(r['end_time'] ?? '') : null;
      const durationSec = source === 'hevy' ? (end ? Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000)) : 0) : parseDurationText(r['duration'] ?? '');
      w = { name, startedAt: start.toISOString(), durationSec, notes: (source === 'hevy' ? r['description'] : r['workout notes']) ?? '', exercises: [] };
      byKey.set(key, w);
    }
    let ex = w.exercises[w.exercises.length - 1];
    if (!ex || ex.name !== exName) {
      ex = { name: exName, notes: (source === 'hevy' ? r['exercise_notes'] : r['notes']) ?? '', sets: [] };
      w.exercises.push(ex);
    }
    let weightKg: number;
    let distanceM: number | null;
    if (source === 'hevy') {
      weightKg = r['weight_kg'] !== undefined ? num(r['weight_kg']) : weightFromDisplay(num(r['weight_lbs'] ?? r['weight_lb']), 'lb');
      const km = r['distance_km'] !== undefined ? num(r['distance_km']) * 1000 : distanceFromDisplay(num(r['distance_miles']), 'mi');
      distanceM = km > 0 ? Math.round(km) : null;
    } else {
      weightKg = weightFromDisplay(num(r['weight']), machineLb?.(exName) || r['weight unit'] === 'lb' ? 'lb' : 'kg');
      const m = num(r['distance_m']);
      distanceM = m > 0 ? Math.round(m) : null;
    }
    const secs = num(source === 'hevy' ? r['duration_seconds'] : r['seconds']);
    const reps = Math.round(num(r['reps']));
    if (!(weightKg > 0) && !(reps > 0) && !(secs > 0) && !distanceM) continue; // rest timer / empty rows
    ex.sets.push({
      weightKg: Math.round(weightKg * 1e6) / 1e6, // enough digits that 45 lb reads back as 45, not 44.99
      reps,
      durationSec: secs > 0 ? Math.round(secs) : null,
      distanceM,
      type: setTypeOf(source === 'hevy' ? r['set_type'] : r['set order']),
    });
  }
  const workouts = [...byKey.values()].map((w) => ({ ...w, exercises: w.exercises.filter((e) => e.sets.length) })).filter((w) => w.exercises.length);
  return { source, workouts: workouts.sort((a, b) => cmp(a.startedAt, b.startedAt)) };
}

/** "Bench Press (Barbell)" and "Barbell Bench Press" → the same key. */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[()[\],/-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

export type Tracking = 'weight_reps' | 'bodyweight' | 'duration' | 'cardio';

export function trackingOf(sets: readonly ImportedSet[]): Tracking {
  if (sets.some((s) => s.distanceM)) return 'cardio';
  if (sets.some((s) => s.weightKg > 0)) return 'weight_reps';
  if (sets.some((s) => s.reps > 0)) return 'bodyweight';
  return 'duration';
}

type Row = Record<string, unknown> & { id: string };
export type WorkoutImportRows = { exercises: Row[]; workouts: Row[]; workout_exercises: Row[]; sets: Row[]; newExerciseNames: string[] };

/**
 * Rows to save. `known` maps nameKey → existing exercise id (built-in or
 * custom); others become custom exercises.
 */
export function workoutImportRows(list: readonly ImportedWorkout[], userId: string, known: ReadonlyMap<string, string>, nowIso: string): WorkoutImportRows {
  const out: WorkoutImportRows = { exercises: [], workouts: [], workout_exercises: [], sets: [], newExerciseNames: [] };
  const custom = new Map<string, string>();
  const exerciseId = (name: string, sets: ImportedSet[]) => {
    const k = nameKey(name);
    const hit = known.get(k) ?? custom.get(k);
    if (hit) return hit;
    const id = stableUuid(`${userId}:import-ex:${k}`);
    custom.set(k, id);
    out.newExerciseNames.push(name);
    out.exercises.push({ id, user_id: userId, name, equipment: equipmentFromName(name), category: 'strength', instructions: [], primary_muscles: [], secondary_muscles: [], notes: null, tracking: trackingOf(sets), created_at: nowIso, updated_at: nowIso });
    return id;
  };
  for (const w of list) {
    const wid = stableUuid(`${userId}:import:${w.startedAt}:${w.name}`);
    const ended = new Date(new Date(w.startedAt).getTime() + w.durationSec * 1000).toISOString();
    let volume = 0;
    let total = 0;
    w.exercises.forEach((ex, ei) => {
      const eid = exerciseId(ex.name, ex.sets);
      const weid = stableUuid(`${wid}:ex:${ei}`);
      out.workout_exercises.push({ id: weid, user_id: userId, workout_id: wid, exercise_id: eid, exercise_name: ex.name, notes: ex.notes || null, position: ei, rest_seconds: null, superset_group: null, created_at: nowIso, updated_at: nowIso });
      ex.sets.forEach((s, si) => {
        if (s.type !== 'warmup') {
          volume += s.weightKg * s.reps;
          total++;
        }
        out.sets.push({
          id: stableUuid(`${weid}:set:${si}`),
          user_id: userId,
          workout_id: wid,
          workout_exercise_id: weid,
          exercise_id: eid,
          weight_kg: s.weightKg,
          reps: s.reps,
          duration_seconds: s.durationSec,
          distance_m: s.distanceM,
          set_type: s.type,
          done: true,
          is_pr: false,
          position: si,
          performed_at: w.startedAt,
          created_at: nowIso,
          updated_at: nowIso,
        });
      });
    });
    out.workouts.push({
      id: wid,
      user_id: userId,
      name: w.name,
      started_at: w.startedAt,
      ended_at: ended,
      duration_seconds: w.durationSec,
      notes: w.notes || null,
      template_id: null,
      total_sets: total,
      total_volume_kg: Math.round(volume * 10) / 10,
      pr_count: 0,
      is_core: null,
      created_at: nowIso,
      updated_at: nowIso,
    });
  }
  return out;
}
