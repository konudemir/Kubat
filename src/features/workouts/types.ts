/** A bundled exercise (data/exercises.ts; own instructions and figures). */
export type BuiltinExercise = {
  id: string;
  name: string;
  equipment: string;
  category: string;
  level: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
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
};

export type ActiveExercise = {
  id: string;
  exerciseId: string;
  name: string;
  notes: string;
  restSeconds: number | null;
  sets: ActiveSet[];
};

export type ActiveWorkout = {
  id: string;
  name: string;
  templateId: string | null;
  startedAt: number;
  notes: string;
  exercises: ActiveExercise[];
  /** Logging a past workout: fixed duration (seconds) instead of "now - startedAt". */
  durationOverride?: number | null;
};

/** Template set target. */
export type TemplateSet = { reps: number | null; weight_kg: number | null };
