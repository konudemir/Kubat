/** Per-exercise muscle weights for every bundled exercise (see upper.ts for the scale and sources). */
import type { MuscleWeights } from '@/features/muscles/logic/regions';
import { LOWER_WEIGHTS } from './lower';
import { UPPER_WEIGHTS } from './upper';

export const MUSCLE_WEIGHTS: Record<string, MuscleWeights> = { ...UPPER_WEIGHTS, ...LOWER_WEIGHTS };
