/** Import: pick a file, then save its rows through the offline queue (src/lib/db.ts). */
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { ALL_BUILTIN_EXERCISES } from '@/features/workouts/data';
import { save } from '@/lib/db';
import type { TableName } from '@/lib/db-types';
import { batchesOf, IMPORT_TABLES, type Backup } from './logic/backup';
import { nameKey, type WorkoutImportRows } from './logic/workouts';

/** Open the system file picker and read the file as text. Null = cancelled (or not supported, e.g. web). */
export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  if (Platform.OS === 'web') return null;
  const res = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (res.canceled || !res.result) return null;
  return { name: res.result.name, text: await res.result.text() };
}

type AnyRow = { id: string } & Record<string, unknown>;
const saveAll = (table: TableName, rows: readonly AnyRow[]) => {
  for (const b of batchesOf(rows)) save(table, b as never);
};

/** Upsert every row of a backup (same ids: restoring twice changes nothing; newer edits are overwritten). */
export function restoreBackup(b: Backup) {
  for (const tv of IMPORT_TABLES) saveAll(tv, b.rows[tv] ?? []);
}

/** nameKey → exercise id for bundled exercises (English names) and the user's custom ones. */
export function knownExercises(custom: readonly { id: string; name: string }[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of ALL_BUILTIN_EXERCISES) m.set(nameKey(e.name), e.id);
  for (const e of custom) if (!m.has(nameKey(e.name))) m.set(nameKey(e.name), e.id);
  return m;
}

export function saveWorkoutImport(r: WorkoutImportRows) {
  saveAll('exercises', r.exercises);
  saveAll('workouts', r.workouts);
  saveAll('workout_exercises', r.workout_exercises);
  saveAll('sets', r.sets);
}
