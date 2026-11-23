import { t } from '@/lib/i18n';
/**
 * Search-first food logging: one ranked list across recent meals, my foods
 * and saved meals. Pure (tested).
 */
export type CandidateKind = 'entry' | 'food' | 'saved';

export type Candidate<T = unknown> = {
  key: string;
  kind: CandidateKind;
  name: string;
  kcal: number;
  /** Times logged in the recent window (entries) — drives "Frequent". */
  count: number;
  /** ISO time of the last log ('' if never). */
  last: string;
  favorite: boolean;
  ref: T;
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Collapse logged entries by title: newest entry per title + how often it was logged. */
export function groupEntries<E extends { title: string; logged_at: string }>(entries: readonly E[]): { entry: E; count: number }[] {
  const by = new Map<string, { entry: E; count: number }>();
  for (const e of entries) {
    const k = norm(e.title || t('Meal'));
    const cur = by.get(k);
    if (!cur) by.set(k, { entry: e, count: 1 });
    else {
      cur.count++;
      if (e.logged_at > cur.entry.logged_at) cur.entry = e;
    }
  }
  return [...by.values()].sort((a, b) => b.entry.logged_at.localeCompare(a.entry.logged_at));
}

/** Most recently logged first. */
export function recentOf<T>(cands: readonly Candidate<T>[], limit = 8): Candidate<T>[] {
  return cands
    .filter((c) => c.kind === 'entry' && c.last)
    .sort((a, b) => b.last.localeCompare(a.last))
    .slice(0, limit);
}

/** Logged at least twice, most often first (ties → more recent). */
export function frequentOf<T>(cands: readonly Candidate<T>[], limit = 8): Candidate<T>[] {
  return cands
    .filter((c) => c.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit);
}

/**
 * Rank candidates for a query: every word must appear in the name. Name
 * starts with the query > a word starts with it > contains it; then
 * favorites, frequency and recency. Empty query → [].
 */
export function searchCandidates<T>(cands: readonly Candidate<T>[], query: string, limit = 30): Candidate<T>[] {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(' ');
  const scored: { c: Candidate<T>; s: number }[] = [];
  for (const c of cands) {
    const n = norm(c.name);
    if (!words.every((w) => n.includes(w))) continue;
    let s = n.startsWith(q) ? 300 : n.split(' ').some((w) => w.startsWith(words[0])) ? 200 : 100;
    if (c.favorite) s += 30;
    s += Math.min(c.count, 20);
    scored.push({ c, s });
  }
  return scored
    .sort((a, b) => b.s - a.s || b.c.last.localeCompare(a.c.last) || a.c.name.localeCompare(b.c.name))
    .slice(0, limit)
    .map((x) => x.c);
}
