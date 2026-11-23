/** Tab routes in bar order (also the left/right swipe order between tabs). */
export const TAB_ORDER = ['today', 'workouts', 'diet', 'progress'] as const;
export type TabName = (typeof TAB_ORDER)[number];

/** Index of the tab a pathname belongs to ('/diet' -> 2), -1 when it is not a tab. */
export function tabIndexOf(pathname: string): number {
  const first = pathname.split('/').filter(Boolean)[0] ?? '';
  return (TAB_ORDER as readonly string[]).indexOf(first);
}

/**
 * Which tab a horizontal swipe ends on: left (negative dx) = next tab,
 * right = previous. Needs a clear swipe (distance or speed in the same
 * direction); stays put at the first/last tab. Pure (tested).
 */
export function swipeTarget(index: number, dx: number, vx: number, count: number = TAB_ORDER.length): number | null {
  const MIN_DX = 60;
  const MIN_VX = 550;
  const dir = dx <= -MIN_DX || (vx <= -MIN_VX && dx < -12) ? 1 : dx >= MIN_DX || (vx >= MIN_VX && dx > 12) ? -1 : 0;
  const next = index + dir;
  return dir !== 0 && index >= 0 && next >= 0 && next < count ? next : null;
}
