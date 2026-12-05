/** Muscle weights for any exercise: hand-made for bundled ones, derived from primary/secondary for custom ones (pure). */
import { MUSCLE_WEIGHTS } from '@/features/workouts/data/weights';
import { weightsFromTaxonomy, type MuscleWeights } from './regions';
import type { ExerciseMuscles } from './stimulus';

type ExLike = { primaryMuscles: readonly string[]; secondaryMuscles: readonly string[]; tracking?: string };

export function muscleWeightsFor(id: string, ex: ExLike | undefined): MuscleWeights {
  return MUSCLE_WEIGHTS[id] ?? (ex ? weightsFromTaxonomy(ex.primaryMuscles, ex.secondaryMuscles) : {});
}

export function exerciseMuscles(id: string, ex: ExLike | undefined): ExerciseMuscles | undefined {
  if (!ex && !MUSCLE_WEIGHTS[id]) return undefined;
  return { weights: muscleWeightsFor(id, ex), tracking: ex?.tracking };
}
