import { swipeTarget, tabIndexOf, TAB_ORDER } from '../tabs';

describe('tab swipe', () => {
  it('finds the tab of a path', () => {
    expect(tabIndexOf('/today')).toBe(0);
    expect(tabIndexOf('/diet')).toBe(2);
    expect(tabIndexOf('/progress')).toBe(3);
    expect(tabIndexOf('/profile')).toBe(-1);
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
});
