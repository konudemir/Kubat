import { nameKey } from '@/features/import/logic/workouts';
import type { ExerciseRow } from '@/lib/db-types';
import { newId } from '@/lib/id';
import { saveCustomExercise, saveTemplate } from '../api/mutations';
import { builtinExercise, customToExercise } from '../exercises';
import type { ExerciseRef, SharedTemplate } from './template';

/** Saves a shared workout as template `id`. Its custom exercises are matched to yours by name, the rest are added. */
export function addSharedTemplate(id: string, shared: SharedTemplate, custom: readonly ExerciseRow[], position: number) {
  const mine = custom.map(customToExercise);
  const customIds = shared.custom.map((c) => mine.find((m) => nameKey(m.name) === nameKey(c.name) && m.tracking === c.tracking)?.id ?? saveCustomExercise(c));
  const idOf = (ref: ExerciseRef) => (typeof ref === 'number' ? customIds[ref] : ref);
  const groups = new Map<number, string>();
  saveTemplate(
    { id, name: shared.name },
    shared.exercises.map((e) => {
      if (e.group !== null && !groups.has(e.group)) groups.set(e.group, newId());
      return {
        key: newId(),
        exerciseId: idOf(e.ref),
        name: typeof e.ref === 'number' ? shared.custom[e.ref].name : (builtinExercise(e.ref)?.name ?? e.ref),
        restSeconds: e.restSeconds,
        sets: e.sets,
        notes: '',
        supersetId: e.group === null ? null : groups.get(e.group),
        alternatives: e.alternatives.filter((a) => typeof a === 'number' || builtinExercise(a)).map(idOf),
      };
    }),
    [],
    position,
  );
}
