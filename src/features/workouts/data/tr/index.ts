/** Turkish text of every bundled exercise, by id (a test checks coverage and shape). */
import { EXERCISES_TR_1 } from './exercises1';
import { EXERCISES_TR_2 } from './exercises2';
import { EXERCISES_TR_3 } from './exercises3';
import { EXERCISES_TR_4 } from './exercises4';
import { EXERCISES_TR_5 } from './exercises5';
import type { ExerciseTr } from './types';

export type { ExerciseTr };
export const EXERCISES_TR: Record<string, ExerciseTr> = { ...EXERCISES_TR_1, ...EXERCISES_TR_2, ...EXERCISES_TR_3, ...EXERCISES_TR_4, ...EXERCISES_TR_5 };
