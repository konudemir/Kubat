/** Tab routes in bar order (also the left/right swipe order between tabs). */
export const TAB_ORDER = ['today', 'workouts', 'diet', 'progress'] as const;
export type TabName = (typeof TAB_ORDER)[number];

/** Index of the tab a pathname IS ('/diet' -> 2), -1 for anything else (also '/diet/add': a screen pushed over the tabs). */
export function tabIndexOf(pathname: string): number {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length !== 1) return -1;
  return (TAB_ORDER as readonly string[]).indexOf(parts[0]);
}

/** Swipes that start this close (dp) to the left/right screen edge are ignored: that is Android's back gesture. */
export const EDGE_ZONE = 24;

/**
 * Decide early whether a touch on a tab screen is a sideways tab swipe
 * (`activate`), a vertical scroll (`fail`, the screen scrolls and the tab
 * never changes) or not clear yet (`wait`). dx/dy = distance from the
 * touch-down point. Diagonal thumb swipes still count when they are clearly
 * more sideways than vertical.
 *
 * Runs on the UI thread inside the gesture, so it MUST stay a worklet
 * ('worklet' directive; tests check `__workletHash`). Calling a plain JS
 * function from a gesture worklet crashes the app in release builds
 * (that was the 2026-11-24.1 swipe crash: `swipeTarget` was called there).
 */
export function swipeIntent(dx: number, dy: number): 'activate' | 'fail' | 'wait' {
  'worklet';
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ay >= 10 && ay >= ax * 0.75) return 'fail';
  if (ax >= 18 && ax >= ay * 1.6) return 'activate';
  return 'wait';
}

/** True when a touch starts in the left/right edge zone (Android back gesture). Worklet, like swipeIntent. */
export function inEdgeZone(x: number, width: number, edge: number = EDGE_ZONE): boolean {
  'worklet';
  return x < edge || x > width - edge;
}

/**
 * Which tab a horizontal swipe ends on: left (negative dx) = next tab,
 * right = previous. Needs a clear swipe (distance or speed in the same
 * direction); stays put at the first/last tab (swiping right on the first
 * tab or left on the last does nothing). Pure (tested). Called on the JS
 * thread only (TabSwipe hands the numbers over with scheduleOnRN).
 */
export function swipeTarget(index: number, dx: number, vx: number, count: number = TAB_ORDER.length): number | null {
  const MIN_DX = 60;
  const MIN_VX = 550;
  const dir = dx <= -MIN_DX || (vx <= -MIN_VX && dx < -12) ? 1 : dx >= MIN_DX || (vx >= MIN_VX && dx > 12) ? -1 : 0;
  const next = index + dir;
  if (!Number.isFinite(dx) || !Number.isFinite(vx) || !Number.isInteger(index)) return null;
  return dir !== 0 && index >= 0 && index < count && next >= 0 && next < count ? next : null;
}
