/**
 * Sharing a workout template (pure, tested). Like a shared exercise, the whole workout travels
 * in the link after "#": exercises, sets × reps (or time / distance), set types, rest, supersets and
 * alternatives. Weights and notes are left out: they are about the person sharing.
 */
import type { SetType, TemplateSet } from '../types';
import { asObject, fromCode, toCode } from './code';
import { cleanName, customFields, readCustom, type CustomShare } from './logic';

/** A bundled exercise id, or the index of one of the link's own custom exercises. */
export type ExerciseRef = string | number;
export type SharedTemplateExercise = { ref: ExerciseRef; sets: TemplateSet[]; restSeconds: number | null; group: number | null; alternatives: ExerciseRef[] };
export type SharedTemplate = { name: string; custom: CustomShare[]; exercises: SharedTemplateExercise[] };

export const SHARED_WORKOUT_PATH = '/shared-workout';
export const MAX_EXERCISES = 60;
const MAX_SETS = 30;
const MAX_ALTERNATIVES = 20;
const TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];

export type ShareInput = {
  name: string;
  exercises: readonly { exerciseId: string; name: string; sets: readonly TemplateSet[]; restSeconds: number | null; supersetId?: string | null; alternatives?: readonly string[] }[];
};

/** `find` = the exercise behind an id; `custom` ones are put into the link itself. */
export function encodeTemplate(tpl: ShareInput, find: (id: string) => (CustomShare & { custom: boolean }) | undefined): string {
  const customIds: string[] = [];
  const custom: Record<string, unknown>[] = [];
  const refOf = (id: string, name?: string): ExerciseRef | null => {
    const ex = find(id);
    if (ex && !ex.custom) return id;
    const at = customIds.indexOf(id);
    if (at >= 0) return at;
    // a deleted custom exercise: only its name is left
    const share: CustomShare | null = ex ?? (name ? { name, equipment: 'other', primaryMuscles: [], secondaryMuscles: [], instructions: [], tracking: 'weight_reps' } : null);
    if (!share) return null;
    custom.push(customFields(share));
    return customIds.push(id) - 1;
  };
  const groups: string[] = [];
  const x = tpl.exercises.map((e) => {
    if (e.supersetId && !groups.includes(e.supersetId)) groups.push(e.supersetId);
    const alts = (e.alternatives ?? []).map((id) => refOf(id)).filter((r) => r !== null);
    return {
      i: refOf(e.exerciseId, e.name),
      s: e.sets.map((s) => trimEnd([s.reps, TYPES.indexOf(s.type ?? 'normal'), s.duration_seconds ?? 0, s.distance_m ?? 0])),
      ...(e.restSeconds === null ? {} : { r: e.restSeconds }),
      ...(e.supersetId ? { g: groups.indexOf(e.supersetId) } : {}),
      ...(alts.length ? { a: alts } : {}),
    };
  });
  return toCode({ v: 1, n: tpl.name, x, ...(custom.length ? { c: custom } : {}) });
}

/** [8, 0, 0, 0] → [8]: keeps links short. */
function trimEnd(v: (number | null)[]): (number | null)[] {
  let n = v.length;
  while (n > 1 && !v[n - 1]) n--;
  return v.slice(0, n);
}

const within = (v: unknown, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max ? v : null);

function readSet(v: unknown): TemplateSet {
  const [reps, type, sec, m] = Array.isArray(v) ? (v as unknown[]) : [];
  const n = within(reps, 1000);
  return { reps: n === null ? null : Math.round(n), weight_kg: null, type: TYPES[typeof type === 'number' ? type : 0] ?? 'normal', duration_seconds: within(sec, 86_400), distance_m: within(m, 1_000_000) };
}

/** Reads a link's code. Links come from other people: anything unknown is dropped, null = not a workout. */
export function decodeTemplate(code: string | null | undefined): SharedTemplate | null {
  const o = fromCode(code);
  if (o?.v !== 1 || !Array.isArray(o.x)) return null;
  const name = cleanName(o.n);
  if (!name) return null;
  // an unreadable custom exercise keeps its place, because exercises point at it by index
  const all = (Array.isArray(o.c) ? o.c : []).slice(0, MAX_EXERCISES * 2).map((c: unknown) => readCustom(asObject(c) ?? {}));
  const custom = all.filter((c) => c !== null);
  const ref = (v: unknown): ExerciseRef | null => {
    if (typeof v === 'string') return v && v.length <= 100 ? v : null;
    const c = typeof v === 'number' ? all[v] : null;
    return c ? custom.indexOf(c) : null;
  };
  const exercises: SharedTemplateExercise[] = [];
  for (const raw of o.x.slice(0, MAX_EXERCISES)) {
    const e = asObject(raw);
    const r = ref(e?.i);
    if (!e || r === null) continue;
    const sets = (Array.isArray(e.s) ? e.s : []).slice(0, MAX_SETS).map(readSet);
    exercises.push({
      ref: r,
      sets: sets.length ? sets : [readSet(null)],
      restSeconds: e.r === 0 ? 0 : within(e.r, 3600),
      group: typeof e.g === 'number' ? e.g : null,
      alternatives: [...new Set((Array.isArray(e.a) ? e.a : []).slice(0, MAX_ALTERNATIVES).map(ref))].filter((a) => a !== null && a !== r) as ExerciseRef[],
    });
  }
  if (!exercises.length) return null;
  // a superset is neighbours with the same group
  return { name, custom, exercises: exercises.map((e, i) => ({ ...e, group: e.group !== null && (exercises[i - 1]?.group === e.group || exercises[i + 1]?.group === e.group) ? e.group : null })) };
}
