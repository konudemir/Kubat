import type { Macros, MealItem } from '../types';
import { parseMealJson } from './parse';
import { PROMPT_MARKERS } from './prompt';

/** Clipboard texts longer than this are never treated as an AI answer. */
export const MAX_CLIPBOARD_CHARS = 50_000;

export type ClipboardMeal = { items: MealItem[]; total: Macros; warnings: string[] };

/**
 * Decide whether clipboard text is a usable AI meal answer.
 * Returns the parsed meal, or null when the text must be ignored:
 * - empty / huge
 * - our own prompt (it contains an example JSON shape with zeros)
 * - not parseable as meal JSON
 * - no item with any calories (empty template, wrong JSON)
 */
export function clipboardMealAnswer(text: string | null | undefined, lastPrompt?: string | null): ClipboardMeal | null {
  const raw = (text ?? '').trim();
  if (!raw || raw.length > MAX_CLIPBOARD_CHARS) return null;
  if (PROMPT_MARKERS.some((m) => raw.includes(m))) return null;
  if (lastPrompt && raw === lastPrompt.trim()) return null;
  const r = parseMealJson(raw);
  if (!r.ok) return null;
  if (!r.items.some((i) => i.calories > 0)) return null;
  return { items: r.items, total: r.total, warnings: r.warnings };
}
