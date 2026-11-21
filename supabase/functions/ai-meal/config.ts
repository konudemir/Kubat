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

/** AI requests per user per UTC day (override with the AI_DAILY_LIMIT_PER_USER function secret). */
export const DEFAULT_DAILY_LIMIT_PER_USER = 30;

/** AI requests for ALL users together per UTC day: a hard cost ceiling (override with AI_DAILY_GLOBAL_CAP). */
export const DEFAULT_DAILY_GLOBAL_CAP = 500;
