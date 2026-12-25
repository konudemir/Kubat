/** Import: pick a file, then save its rows through the offline queue (src/lib/db.ts). */
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { ALL_BUILTIN_EXERCISES } from '@/features/workouts/data';
import { save } from '@/lib/db';
import type { TableName } from '@/lib/db-types';
import { batchesOf, IMPORT_TABLES, type Backup } from './logic/backup';
import { nameKey, type WorkoutImportRows } from './logic/workouts';
import { STRONG_NAMES } from './logic/strongNames';
import { equipmentFromName, isMachine } from '@/features/workouts/logic/weightUnit';

/** Open the system file picker and read the file as text. Null = cancelled. */
export async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  if (Platform.OS === 'web') return pickOnWeb();
  const res = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (res.canceled || !res.result) return null;
  return { name: res.result.name, text: await res.result.text() };
}

type WebFile = { name: string; text: () => Promise<string> };
type WebInput = {
  type: string;
  accept: string;
  files: ArrayLike<WebFile> | null;
  onchange: (() => void) | null;
  addEventListener: (ev: 'cancel', fn: () => void) => void;
  click: () => void;
};

/** Web: a hidden <input type="file"> (the browser's own file dialog). */
function pickOnWeb(): Promise<{ name: string; text: string } | null> {
  const doc = (globalThis as unknown as { document?: { createElement: (tag: 'input') => WebInput } }).document;
  if (!doc) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = '.json,.csv,application/json,text/csv,text/plain';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      f.text().then((text) => resolve({ name: f.name, text }), reject);
    };
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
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
  // Strong's own names for bundled exercises ("Lat Pulldown (Cable)"); the user's exercise of that name wins.
  for (const [name, id] of Object.entries(STRONG_NAMES)) if (!m.has(nameKey(name))) m.set(nameKey(name), id);
  return m;
}

/** Is an exercise of an import file done on a machine or cable? (the matched exercise's equipment, else its name) */
export function machineCheck(custom: readonly { id: string; name: string; equipment: string }[]): (name: string) => boolean {
  const known = knownExercises(custom);
  const equipment = new Map([...ALL_BUILTIN_EXERCISES, ...custom].map((e) => [e.id, e.equipment]));
  return (name) => {
    const eq = equipment.get(known.get(nameKey(name)) ?? '');
    return isMachine(eq && eq !== 'other' ? eq : equipmentFromName(name));
  };
}

export function saveWorkoutImport(r: WorkoutImportRows) {
  saveAll('exercises', r.exercises);
  saveAll('workouts', r.workouts);
  saveAll('workout_exercises', r.workout_exercises);
  saveAll('sets', r.sets);
}
