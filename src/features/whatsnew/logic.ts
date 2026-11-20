import type { ReleaseNote } from '@/lib/releaseNotes';

/** Compare build labels 'YYYY-MM-DD.N' (N numeric, so .10 > .9). */
export function compareLabels(a: string, b: string): number {
  const [da, na] = a.split('.');
  const [db, nb] = b.split('.');
  if (da !== db) return da < db ? -1 : 1;
  return (Number(na) || 0) - (Number(nb) || 0);
}

/**
 * Release notes to show after launching `current`:
 * - same label as last seen -> nothing
 * - never seen anything -> only the current build's notes
 * - otherwise every entry newer than lastSeen up to current (newest first)
 */
export function notesToShow(lastSeen: string | null, current: string, all: readonly ReleaseNote[]): ReleaseNote[] {
  if (lastSeen === current) return [];
  const upTo = all.filter((n) => compareLabels(n.label, current) <= 0);
  const picked = lastSeen === null ? upTo.filter((n) => n.label === current) : upTo.filter((n) => compareLabels(n.label, lastSeen) > 0);
  return [...picked].sort((a, b) => compareLabels(b.label, a.label));
}
