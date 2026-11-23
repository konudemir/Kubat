/**
 * Default Push / Pull / Legs templates every user gets once.
 * IDs are derived from the user id (stableUuid) so seeding on two devices
 * upserts the same rows instead of creating duplicates.
 */
import type { TemplateSet } from '../types';
import { t } from '@/lib/i18n';

export type StarterExercise = { exerciseId: string; name: string; sets: number; reps: number; restSeconds: number };
export type StarterTemplate = { key: 'push' | 'pull' | 'legs'; name: string; notes: string; exercises: StarterExercise[] };

const ex = (exerciseId: string, name: string, sets: number, reps: number, restSeconds: number): StarterExercise => ({ exerciseId, name, sets, reps, restSeconds });

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    key: 'push',
    get name() { return t('Push'); },
    get notes() { return t('Chest, shoulders, triceps'); },
    exercises: [
      ex('Barbell_Bench_Press_-_Medium_Grip', 'Bench Press (Barbell)', 4, 8, 150),
      ex('Incline_Dumbbell_Press', 'Incline Dumbbell Press', 3, 10, 120),
      ex('Standing_Military_Press', 'Overhead Press (Barbell)', 3, 8, 120),
      ex('Side_Lateral_Raise', 'Side Lateral Raise', 3, 12, 60),
      ex('Triceps_Pushdown', 'Triceps Pushdown', 3, 12, 60),
      ex('Dips_-_Triceps_Version', 'Dips', 3, 10, 90),
    ],
  },
  {
    key: 'pull',
    get name() { return t('Pull'); },
    get notes() { return t('Back, rear delts, biceps'); },
    exercises: [
      ex('Pullups', 'Pull-Up', 4, 8, 120),
      ex('Bent_Over_Barbell_Row', 'Bent Over Row (Barbell)', 4, 8, 120),
      ex('Seated_Cable_Rows', 'Seated Cable Rows', 3, 10, 90),
      ex('Face_Pull', 'Face Pull', 3, 15, 60),
      ex('Barbell_Curl', 'Barbell Curl', 3, 10, 60),
      ex('Hammer_Curls', 'Hammer Curls', 3, 12, 60),
    ],
  },
  {
    key: 'legs',
    get name() { return t('Legs'); },
    get notes() { return t('Quads, hamstrings, glutes, calves'); },
    exercises: [
      ex('Barbell_Squat', 'Squat (Barbell)', 4, 6, 180),
      ex('Romanian_Deadlift', 'Romanian Deadlift', 3, 8, 150),
      ex('Leg_Press', 'Leg Press', 3, 10, 120),
      ex('Lying_Leg_Curls', 'Lying Leg Curls', 3, 12, 60),
      ex('Leg_Extensions', 'Leg Extensions', 3, 12, 60),
      ex('Standing_Calf_Raises', 'Standing Calf Raises', 4, 12, 60),
    ],
  },
];

/** Target sets for the template editor / active workout (weight left empty: the user fills it in). */
export function starterSets(e: StarterExercise): TemplateSet[] {
  return Array.from({ length: e.sets }, () => ({ reps: e.reps, weight_kg: null }));
}

/** Deterministic UUID-shaped id from a string (FNV-1a, 4 rounds). Not cryptographic — just stable. */
export function stableUuid(seed: string): string {
  const parts: string[] = [];
  for (let round = 0; round < 4; round++) {
    let h = 0x811c9dc5 ^ (round * 0x9e3779b1);
    const s = `${round}:${seed}`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    parts.push((h >>> 0).toString(16).padStart(8, '0'));
  }
  const hex = parts.join('');
  // version 4 / RFC 4122 variant bits so Postgres + validators accept it
  const v = `4${hex.slice(13, 16)}`;
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16) + hex.slice(17, 20);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${v}-${variant}-${hex.slice(20, 32)}`;
}

/** Templates (and their exercises) the user is missing: skip any whose id exists or whose name is already used. */
export function missingStarters(existing: readonly { id: string; name: string }[], userId: string): StarterTemplate[] {
  const ids = new Set(existing.map((tv) => tv.id));
  const names = new Set(existing.map((tv) => tv.name.trim().toLowerCase()));
  return STARTER_TEMPLATES.filter((tv) => !ids.has(stableUuid(`${userId}:tpl:${tv.key}`)) && !names.has(tv.name.toLowerCase()) && !names.has(`${tv.name.toLowerCase()} day`));
}
