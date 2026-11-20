import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { motion, radius, spacing, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  raised?: boolean;
  padded?: boolean;
  /** Accent-tinted card (active workout, highlights). */
  tone?: 'default' | 'accent';
  /** Staggered fade/slide-in on mount: pass the card's index on the screen. */
  enterIndex?: number;
  /** Animate size/position changes (rows added/removed inside). */
  animateLayout?: boolean;
  haptics?: boolean;
};

/** Surface card: 20px radius, thin border, 16px padding, press-scale when tappable. */
export function Card({ children, onPress, onLongPress, style, raised, padded = true, tone = 'default', enterIndex, haptics, animateLayout }: Props) {
  const { c } = useTheme();
  const base: ViewStyle = {
    backgroundColor: tone === 'accent' ? c.accentSoft : raised ? c.surfaceRaised : c.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: tone === 'accent' ? c.accent : c.border,
    padding: padded ? spacing.lg : 0,
    overflow: 'hidden',
  };
  const body =
    !onPress && !onLongPress ? (
      <View style={[base, style]}>{children}</View>
    ) : (
      <PressableScale onPress={onPress} onLongPress={onLongPress} haptics={haptics} style={[base, style]}>
        {children}
      </PressableScale>
    );
  if (enterIndex === undefined && !animateLayout) return body;
  return (
    <Animated.View
      entering={enterIndex === undefined ? undefined : FadeInDown.duration(420).delay(enterIndex * motion.stagger).springify().damping(18)}
      layout={animateLayout ? LinearTransition.springify().damping(18) : undefined}>
      {body}
    </Animated.View>
  );
}

/** Fade/slide-in wrapper for any block (same motion as Card enterIndex). */
export function Enter({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={style} entering={FadeInDown.duration(420).delay(index * motion.stagger).springify().damping(18)}>
      {children}
    </Animated.View>
  );
}
