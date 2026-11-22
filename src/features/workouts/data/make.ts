import type { BuiltinExercise, Tracking } from '../types';

/** Compact constructor for the extended library entries. */
export function x(
  id: string,
  name: string,
  equipment: string,
  level: 'beginner' | 'intermediate' | 'expert',
  primaryMuscles: string[],
  secondaryMuscles: string[],
  instructions: string[],
  tips: string[],
  mistakes: string[],
  tracking: Tracking = 'weight_reps',
  category = tracking === 'cardio' ? 'cardio' : 'strength',
): BuiltinExercise {
  return { id, name, equipment, category, level, primaryMuscles, secondaryMuscles, instructions, tips, mistakes, tracking };
}
