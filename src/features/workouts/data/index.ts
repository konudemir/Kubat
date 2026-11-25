/** Every bundled exercise: the core set (+ its coaching) and the extended library. */
import type { BuiltinExercise } from '../types';
import { CORE_COACHING } from './coaching';
import { BUILTIN_EXERCISES } from './exercises';
import { EXTENDED_GYM } from './extendedGym';
import { EXTENDED_LOWER } from './extendedLower';
import { EXTENDED_UPPER } from './extendedUpper';

export const ALL_BUILTIN_EXERCISES: BuiltinExercise[] = [...BUILTIN_EXERCISES.map((e) => ({ ...e, ...CORE_COACHING[e.id] })), ...EXTENDED_UPPER, ...EXTENDED_LOWER, ...EXTENDED_GYM];
