/**
 * One tap = one screen (pure, tested). While a screen change we asked for is
 * on its way, further taps are leftovers of an impatient double tap: they must
 * not open a second screen, go back twice or save something twice.
 *
 * begin()     a navigation was sent → busy until it lands.
 * committed() the navigation state changed (root layout) → busy for the length
 *             of the slide, then free. Taps queued while the phone was working
 *             arrive right after this, so they are still ignored.
 */
/** The slide between screens (motion.base) plus a little: taps in this time hit the old screen. */
export const SETTLE_MS = 300;
/** A navigation that never lands must not block the app. */
export const PENDING_MAX_MS = 3000;

export function createNavGuard(now: () => number = Date.now) {
  let pendingSince: number | null = null;
  let settledAt = 0;
  return {
    busy(): boolean {
      const n = now();
      if (pendingSince !== null) {
        if (n - pendingSince < PENDING_MAX_MS) return true;
        pendingSince = null;
      }
      return n < settledAt;
    },
    begin() {
      pendingSince = now();
    },
    committed() {
      // A change we didn't ask for (Android back, swipe) frees the app at once.
      settledAt = pendingSince === null ? 0 : now() + SETTLE_MS;
      pendingSince = null;
    },
  };
}

export const navGuard = createNavGuard();

/** Wrap a press handler so it does nothing while a screen change is on its way. */
export function guardPress<A extends unknown[]>(fn: ((...a: A) => void) | null | undefined): ((...a: A) => void) | undefined {
  if (!fn) return undefined;
  return (...a) => {
    if (!navGuard.busy()) fn(...a);
  };
}
