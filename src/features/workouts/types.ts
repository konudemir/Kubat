/**
 * How a set is logged:
 * - weight_reps: kg × reps (barbell, dumbbell, machine, cable)
 * - bodyweight: reps, optional added kg (pull-ups, dips, push-ups)
 * - duration: time held (plank, dead hang)
 * - cardio: distance + time (treadmill, bike, rower)
 */
export type Tracking = 'weight_reps' | 'bodyweight' | 'duration' | 'cardio';

/** A bundled exercise (data/exercises*.ts; own instructions, tips and figures). */
export type BuiltinExercise = {
  id: string;
  name: string;
  equipment: string;
  category: string;
  level: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  /** Default weight_reps. */
  tracking?: Tracking;
  /** Short form cues ("Keep your ribs down"). */
  tips?: string[];
  /** Common mistakes to avoid. */
  mistakes?: string[];
};

/** Unified exercise (built-in or custom). */
export type Exercise = {
  id: string;
  name: string;
  equipment: string;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  custom: boolean;
  tracking: Tracking;
  tips: string[];
  mistakes: string[];
  level?: string;
};

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

/** A set inside the in-progress workout (weights stored in kg). */
export type ActiveSet = {
  id: string;
  weightKg: number | null;
  reps: number | null;
  done: boolean;
  type: SetType;
  completedAt?: number;
  /** Timed / cardio sets (seconds). */
  durationSec?: number | null;
  /** Cardio sets (meters). */
  distanceM?: number | null;
};

export type ActiveExercise = {
  id: string;
  exerciseId: string;
  name: string;
  notes: string;
  restSeconds: number | null;
  sets: ActiveSet[];
  /** How sets are logged (missing on workouts started before 2026-11-22 = weight_reps). */
  tracking?: Tracking;
  /** Exercises sharing a superset id are done back to back; rest starts after the last one. */
  supersetId?: string | null;
  /** Alternatives: the exercise this slot started as (its own alternatives list is used). */
  baseId?: string;
  /** Alternatives set on the template for this slot (exercise ids). */
  templateAlts?: string[];
  /** Sets of the other alternatives you swiped away from, by exercise id. */
  stash?: Record<string, ExerciseVariant>;
};

/** A stashed alternative of a live exercise slot. `rowId` = its workout_exercises id if it gets saved. */
export type ExerciseVariant = { rowId: string; name: string; tracking?: Tracking; sets: ActiveSet[] };

export type ActiveWorkout = {
  id: string;
  name: string;
  templateId: string | null;
  startedAt: number;
  notes: string;
  exercises: ActiveExercise[];
  /** Logging a past workout: fixed duration (seconds) instead of "now - startedAt". */
  durationOverride?: number | null;
  /** Editing a finished workout: saving replaces that workout's exercises and sets. */
  editing?: boolean;
};

/** Template set target (stored in template_exercises.sets jsonb). */
export type TemplateSet = { reps: number | null; weight_kg: number | null; type?: SetType; duration_seconds?: number | null; distance_m?: number | null };
