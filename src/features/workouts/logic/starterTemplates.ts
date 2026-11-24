/**
 * Default Push / Pull / Legs templates every user gets once.
 * IDs are derived from the user id (stableUuid) so seeding on two devices
 * upserts the same rows instead of creating duplicates.
 */
import type { TemplateSet } from '../types';
import { t } from '@/lib/i18n';

/** One target set: [kg, reps]. */
type Pair = readonly [number, number];
export type StarterExercise = { exerciseId: string; name: string; sets: readonly Pair[]; restSeconds: number };
export type StarterTemplate = { key: 'push' | 'pull' | 'legs'; name: string; notes: string; exercises: StarterExercise[] };

const ex = (exerciseId: string, name: string, sets: readonly Pair[], restSeconds = 90): StarterExercise => ({ exerciseId, name, sets, restSeconds });
const same = (n: number, kg: number, reps: number): Pair[] => Array.from({ length: n }, () => [kg, reps] as const);

/**
 * Bump when the starter contents change: accounts that already have the
 * starters get their exercises replaced once (names are kept).
 * v2 (2026-11-24): the owner's own machine-based routine. v3: exact machines.
 */
export const STARTER_VERSION = 3;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    key: 'push',
    get name() { return t('Push'); },
    get notes() { return t('Chest, shoulders, triceps'); },
    exercises: [
      ex('Machine_Chest_Press', 'Chest Press (Machine)', [[100, 12], [110, 12], [110, 8], [100, 10]], 120),
      ex('Pec_Deck_Fly', 'Pec Deck Fly', [[70, 12], [80, 10], [80, 10]]),
      ex('Machine_Shoulder_Press', 'Shoulder Press (Machine)', same(3, 50, 12)),
      ex('Side_Lateral_Raise', 'Side Lateral Raise', same(3, 20, 12), 60),
      ex('Machine_Triceps_Extension', 'Triceps Extension (Machine)', same(3, 120, 12), 60),
    ],
  },
  {
    key: 'pull',
    get name() { return t('Pull'); },
    get notes() { return t('Back, rear delts, biceps'); },
    exercises: [
      ex('Wide-Grip_Lat_Pulldown', 'Lat Pulldown', [[90, 12], [90, 12], [90, 8], [80, 10]], 120),
      ex('Iso-Lateral_Row', 'Iso-Lateral Row (Machine)', same(4, 70, 10)),
      ex('Reverse_Fly_Machine', 'Reverse Fly (Machine)', same(3, 40, 10), 60),
      ex('Dumbbell_Curl', 'Bicep Curl (Dumbbell)', [[20, 12], [30, 12], [30, 10]], 60),
      ex('Hammer_Curls', 'Hammer Curls', [[20, 10], [30, 8], [30, 8]], 60),
    ],
  },
  {
    key: 'legs',
    get name() { return t('Legs'); },
    get notes() { return t('Quads, hamstrings, glutes, calves'); },
    exercises: [
      ex('Leg_Extensions', 'Leg Extensions', [...same(4, 80, 15), ...same(2, 90, 12)]),
      ex('Seated_Leg_Press', 'Seated Leg Press (Machine)', [...same(3, 110, 12), ...same(3, 120, 12)], 120),
    ],
  },
];

/** Target sets for the template editor / active workout. */
export function starterSets(e: StarterExercise): TemplateSet[] {
  return e.sets.map(([kg, reps]) => ({ reps, weight_kg: kg }));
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
