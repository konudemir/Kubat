import { inEdgeZone, swipeIntent, swipeTarget, tabIndexOf, TAB_ORDER } from '../tabs';

describe('tab swipe', () => {
  it('finds the tab of a path', () => {
    expect(tabIndexOf('/today')).toBe(0);
    expect(tabIndexOf('/diet')).toBe(2);
    expect(tabIndexOf('/progress')).toBe(3);
    expect(tabIndexOf('/profile')).toBe(-1);
    expect(tabIndexOf('/diet/add')).toBe(-1);
    expect(tabIndexOf('/')).toBe(-1);
  });

  it('left swipe = next tab, right swipe = previous', () => {
    expect(swipeTarget(0, -80, 0)).toBe(1);
    expect(swipeTarget(2, 90, 0)).toBe(1);
    expect(swipeTarget(1, -30, -900)).toBe(2); // short but fast
  });

  it('needs a clear swipe and stops at the ends', () => {
    expect(swipeTarget(1, -30, -100)).toBeNull();
    expect(swipeTarget(1, 30, -900)).toBeNull(); // speed against the direction
    expect(swipeTarget(0, 120, 0)).toBeNull();
    expect(swipeTarget(TAB_ORDER.length - 1, -120, 0)).toBeNull();
    expect(swipeTarget(-1, -120, 0)).toBeNull();
  });

  it('vertical scrolling never becomes a tab swipe; clear sideways swipes do', () => {
    expect(swipeIntent(2, 30)).toBe('fail'); // scroll
    expect(swipeIntent(14, 16)).toBe('fail'); // diagonal, mostly vertical
    expect(swipeIntent(-30, 8)).toBe('activate'); // left with a little drift
    expect(swipeIntent(40, -20)).toBe('activate'); // right, thumb arc
    expect(swipeIntent(10, 3)).toBe('wait'); // too short to tell
    expect(swipeIntent(20, 14)).toBe('wait');
  });

  it('ignores swipes that start in the screen-edge zone (Android back gesture)', () => {
    expect(inEdgeZone(10, 400)).toBe(true);
    expect(inEdgeZone(390, 400)).toBe(true);
    expect(inEdgeZone(24, 400)).toBe(false);
    expect(inEdgeZone(200, 400)).toBe(false);
  });

  it('never returns a tab outside the bar (bad input = no navigation)', () => {
    for (let i = -2; i < TAB_ORDER.length + 2; i++) {
      for (const dx of [-500, -80, 0, 80, 500]) {
        const to = swipeTarget(i, dx, 0);
        if (to !== null) {
          expect(to).toBeGreaterThanOrEqual(0);
          expect(to).toBeLessThan(TAB_ORDER.length);
        }
      }
    }
    expect(swipeTarget(0, NaN, 0)).toBeNull();
    expect(swipeTarget(1.5, -100, 0)).toBeNull();
    expect(swipeTarget(TAB_ORDER.length, 100, 0)).toBeNull();
  });
});
