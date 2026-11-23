import { Icon } from './Icon';
import { createContext, useContext, useState } from 'react';
import { useTabSwipeGesture } from '@/features/navigation/TabSwipe';
import { View } from 'react-native';
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { icon, motion, spacing, useTheme } from '@/theme';

/** Screen-level gestures (e.g. Diet's day-switch fling) that a row swipe should win over. */
export const ParentGesturesContext = createContext<GestureType[]>([]);

/**
 * Swipe a row left to delete: red reveal with a trash icon that grows past
 * the threshold, spring back otherwise. The row slides out before onDelete.
 */
export function SwipeToDelete({ children, onDelete, enabled = true }: { children: React.ReactNode; onDelete: () => void; enabled?: boolean }) {
  const { c } = useTheme();
  const tabSwipe = useTabSwipeGesture();
  const parents = [...useContext(ParentGesturesContext), ...(tabSwipe ? [tabSwipe] : [])];
  const [w, setW] = useState(360);
  const x = useSharedValue(0);
  const armed = useSharedValue(0);
  const threshold = Math.min(140, w * 0.35);
  const fire = () => {
    haptic.warning();
    onDelete();
  };
  const tick = () => haptic.select();
  let pan = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-14, 14])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      x.set(Math.min(0, e.translationX));
      const a = -e.translationX > threshold ? 1 : 0;
      if (a !== armed.value) {
        armed.set(a);
        scheduleOnRN(tick);
      }
    })
    .onEnd((e) => {
      if (-e.translationX > threshold || e.velocityX < -1100) {
        x.set(
          withTiming(-w, { duration: motion.fast }, (fin) => {
            if (fin) scheduleOnRN(fire);
          }),
        );
      } else {
        x.set(withTiming(0, { duration: motion.fast }));
      }
      armed.set(0);
    });
  if (parents.length) pan = pan.blocksExternalGesture(...parents);
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-x.value, [10, 60], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.danger, alignItems: 'flex-end', justifyContent: 'center', paddingRight: spacing.xl }}>
        <Animated.View style={iconStyle}>
          <Icon name="trash" size={icon.md} color={c.white} />
        </Animated.View>
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: c.surface }, row]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}
