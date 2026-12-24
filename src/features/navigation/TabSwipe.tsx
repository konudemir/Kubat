import { usePathname } from 'expo-router';
import { createContext, useContext, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { recordError } from '@/lib/crash';
import { haptic } from '@/lib/haptics';
import { motion } from '@/theme';
import { inEdgeZone, swipeIntent, swipeTarget, tabIndexOf, TAB_ORDER } from './tabs';
import { router } from '@/lib/nav';

/**
 * The tab-swipe gesture of the current tab screen. Horizontal gestures inside
 * it (swipe-to-delete rows, chart scrubbing, chip rows, the Diet date bar)
 * block it so they keep working.
 */
export const TabSwipeContext = createContext<GestureType | null>(null);

/** Gestures that should win over the tab swipe (null outside a tab screen). */
export function useTabSwipeGesture(): GestureType | null {
  return useContext(TabSwipeContext);
}

/**
 * Swipe left/right anywhere on a tab screen to move to the next/previous tab.
 * The content follows the finger a little; the tab change itself slides
 * (tab layout's scene interpolator). Vertical scrolling is untouched: the
 * gesture activates by hand only when the movement is clearly sideways
 * (`swipeIntent`) and fails as soon as it looks vertical, or when the touch
 * starts in the screen-edge zone (Android back gesture). Rows that handle
 * their own swipe (SwipeToDelete) block it, so a swipe that starts on them
 * acts on the row.
 *
 * Thread rule (the 2026-11-24.1 crash): the gesture callbacks below run on the
 * UI thread. They may only touch shared values, plain numbers and worklets
 * (`swipeIntent`, `inEdgeZone`). Everything else — picking the tab, haptics,
 * navigation — happens in `finish` on the JS thread via scheduleOnRN.
 * `__tests__/workletSafety.test.ts` fails if a gesture worklet calls a plain
 * function directly.
 */
export function TabSwipe({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const index = tabIndexOf(pathname);
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const last = TAB_ORDER.length - 1;

  // JS thread: decide where the swipe goes and navigate (never throws into the gesture).
  const finish = (dx: number, vx: number) => {
    const to = swipeTarget(index, dx, vx);
    if (to === null) return;
    try {
      haptic.select();
      router.navigate(`/${TAB_ORDER[to]}`);
    } catch (e) {
      recordError(e, false, 'tab-swipe');
    }
  };

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(index >= 0)
        .manualActivation(true)
        .onTouchesDown((e, manager) => {
          const p = e.allTouches[0];
          if (!p) return;
          if (inEdgeZone(p.absoluteX, width)) {
            manager.fail();
            return;
          }
          startX.set(p.absoluteX);
          startY.set(p.absoluteY);
        })
        .onTouchesMove((e, manager) => {
          const p = e.allTouches[0];
          if (!p || e.numberOfTouches > 1) {
            manager.fail();
            return;
          }
          const intent = swipeIntent(p.absoluteX - startX.value, p.absoluteY - startY.value);
          if (intent === 'activate') manager.activate();
          else if (intent === 'fail') manager.fail();
        })
        .onUpdate((e) => {
          const atEdge = (index === 0 && e.translationX > 0) || (index === last && e.translationX < 0);
          x.set(e.translationX * (atEdge ? 0.08 : 0.22));
        })
        .onEnd((e) => {
          scheduleOnRN(finish, e.translationX, e.velocityX);
          x.set(withTiming(0, { duration: motion.base }));
        })
        .onFinalize(() => {
          if (x.value !== 0) x.set(withTiming(0, { duration: motion.base }));
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, width],
  );
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <TabSwipeContext.Provider value={pan}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>
      </GestureDetector>
    </TabSwipeContext.Provider>
  );
}
