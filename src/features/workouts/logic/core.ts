/**
 * Which workouts are core workouts (pure, tested).
 * The user's own answer (`workouts.is_core`) wins; else the workout's name ("Core", "Abs day");
 * else more than half of the working sets train the core. Cardio sets don't count either way.
 */
export const CORE_WORKOUT_SHARE = 0.5;

type CoreExercise = { primaryMuscles: readonly string[]; tracking?: string; category?: string; custom?: boolean; name?: string };
type CoreSet = { exercise_id: string; set_type: string; done?: boolean };
type Lookup = (id: string) => CoreExercise | undefined;

/** Lower case, Turkish letters to plain ones, punctuation to spaces. */
const fold = (s: string) =>
  s
    .replace(/[İI]/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const CORE_NAME =
  /\b(abs?|abdominals?|core|crunch(es)?|sit ?ups?|v ?ups?|planks?|hollow|russian twists?|obliques?|side bends?|wood ?chop(s|per|pers)?|dead ?bugs?|bird ?dogs?|toes? to bar|flutter kicks?|scissor kicks?|(?<!side )(leg|knee) raises?|heel (touch|touches|taps?)|dragon flags?|l ?sits?|jack ?knife|mountain climbers?|pallof|roll ?outs?|mekik|karin|bacak kaldirma|diz kaldirma)\b/;

/** Trains the core: abs as a primary muscle, or a custom exercise (imported ones have no muscles) named like one. */
export function isCoreExercise(e: CoreExercise | undefined): boolean {
  if (!e) return false;
  if (e.primaryMuscles.includes('abdominals')) return true;
  return !!e.custom && CORE_NAME.test(fold(e.name ?? ''));
}

const CORE_WORD = /^(core|abs?|abdominals?|karin|six|pack)$/;
const FILLER_WORD = /^(workout|day|session|training|routine|and|antrenmani?|gunu?|ve|\d+|[a-d])$/;

/** "Core", "Abs day 2", "Karın antrenmanı" – but not "Legs & abs". */
export function isCoreWorkoutName(name: string): boolean {
  const words = fold(name).split(' ');
  return words.some((w) => CORE_WORD.test(w)) && words.every((w) => CORE_WORD.test(w) || FILLER_WORD.test(w));
}

/** True when more than half of the completed working sets (cardio left out) are core exercises. */
export function isCoreWorkout(sets: readonly CoreSet[], lookup: Lookup): boolean {
  let all = 0;
  let core = 0;
  for (const s of sets) {
    if (s.done === false || s.set_type === 'warmup') continue;
    const e = lookup(s.exercise_id);
    const isCore = isCoreExercise(e);
    if (!isCore && (e?.tracking === 'cardio' || e?.category === 'cardio')) continue;
    all++;
    if (isCore) core++;
  }
  return all > 0 && core / all > CORE_WORKOUT_SHARE;
}

/** Ids of the core workouts. `sets` may cover more workouts than `workouts` (their name / own answer unknown). */
export function coreWorkoutIds(
  sets: readonly (CoreSet & { workout_id: string })[],
  lookup: Lookup,
  workouts: readonly { id: string; name: string; is_core?: boolean | null }[] = [],
): Set<string> {
  const by = new Map<string, CoreSet[]>();
  for (const s of sets) {
    const list = by.get(s.workout_id);
    if (list) list.push(s);
    else by.set(s.workout_id, [s]);
  }
  const out = new Set<string>();
  for (const [id, list] of by) if (isCoreWorkout(list, lookup)) out.add(id);
  for (const w of workouts) {
    if (w.is_core ?? (out.has(w.id) || isCoreWorkoutName(w.name))) out.add(w.id);
    else out.delete(w.id);
  }
  return out;
}

/** Splits workouts into core and normal (gym) counts. */
export function splitWorkoutCounts(workouts: readonly { id: string }[], core: ReadonlySet<string>): { gym: number; core: number } {
  let c = 0;
  for (const w of workouts) if (core.has(w.id)) c++;
  return { gym: workouts.length - c, core: c };
}
