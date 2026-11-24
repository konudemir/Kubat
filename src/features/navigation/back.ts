import { tabIndexOf } from './tabs';

/** Second back press on Today within this window closes the app. */
export const EXIT_WINDOW_MS = 2000;

export type BackAction = 'pass' | 'go-today' | 'warn' | 'exit';

/**
 * Android back on the tab screens (pure, tested):
 * - not on a tab (a pushed screen) → 'pass' (normal stack back)
 * - Workouts / Diet / Progress → 'go-today'
 * - Today → 'warn' ("Press back again to exit"), or 'exit' when the previous
 *   back press was less than EXIT_WINDOW_MS ago.
 */
export function backAction(pathname: string, lastBackAt: number | null, now: number): BackAction {
  const i = tabIndexOf(pathname);
  if (i < 0) return 'pass';
  if (i > 0) return 'go-today';
  return lastBackAt !== null && now - lastBackAt >= 0 && now - lastBackAt < EXIT_WINDOW_MS ? 'exit' : 'warn';
}
