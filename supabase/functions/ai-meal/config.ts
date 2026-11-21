/**
 * Built-in AI meal logging — the ONE place to change the model.
 * claude-opus-5-5 = most accurate; claude-haiku-5-5 is ~40x cheaper per token
 * if cost ever matters more than accuracy.
 */
export const AI_MODEL = 'claude-opus-5-5';

/** Thinking depth / cost. Meal estimates are routine: low is enough. */
export const AI_EFFORT = 'low' as const;

export const MAX_OUTPUT_TOKENS = 16000;

/** Longest meal description accepted (characters). */
export const MAX_DESCRIPTION_CHARS = 1000;
