import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { guardPress, navGuard } from '@/lib/navGuard';
import { motion } from '@/theme';

const APressable = Animated.createAnimatedComponent(Pressable);
const EASE = Easing.out(Easing.quad);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed (default motion.pressScale). */
  scaleTo?: number;
  /** Light haptic on press. */
  haptics?: boolean;
};

/**
 * The pressed state for controls (buttons, tiles, cards): a quick, eased
 * scale-down — no spring, no bounce. List rows use `motion.pressedOpacity`.
 */
export function PressableScale({ style, scaleTo = motion.pressScale, haptics, onPressIn, onPressOut, onPress, onLongPress, disabled, ...rest }: Props) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        s.set(withTiming(scaleTo, { duration: 90, easing: EASE }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withTiming(1, { duration: motion.fast, easing: EASE }));
        onPressOut?.(e);
      }}
      onPress={
        onPress
          ? (e) => {
              // A leftover double tap while a screen is opening/closing (lib/navGuard.ts).
              if (navGuard.busy()) return;
              if (haptics) haptic.tap();
              onPress(e);
            }
          : undefined
      }
      onLongPress={guardPress(onLongPress)}
      style={[style, anim]}
    />
  );
}
