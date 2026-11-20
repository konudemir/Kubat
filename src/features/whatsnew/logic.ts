import type { ReleaseNote } from '@/lib/releaseNotes';

/** Compare build labels 'YYYY-MM-DD.N' (N numeric, so .10 > .9). */
export function compareLabels(a: string, b: string): number {
  const [da, na] = a.split('.');
  const [db, nb] = b.split('.');
  if (da !== db) return da < db ? -1 : 1;
  return (Number(na) || 0) - (Number(nb) || 0);
}

/** Last build label before release notes existed: a device that never saw any notes counts from here. */
export const NOTES_BASELINE = '2026-11-20.4';

/**
 * Release notes to show after launching `current`: every entry newer than the
 * last label this device saw (never seen -> NOTES_BASELINE) up to `current`,
 * newest first. Brand-new accounts are marked as seen after onboarding.
 */
export function notesToShow(lastSeen: string | null, current: string, all: readonly ReleaseNote[]): ReleaseNote[] {
  if (lastSeen === current) return [];
  const since = lastSeen ?? NOTES_BASELINE;
  const picked = all.filter((n) => compareLabels(n.label, current) <= 0 && compareLabels(n.label, since) > 0);
  return [...picked].sort((a, b) => compareLabels(b.label, a.label));
}
