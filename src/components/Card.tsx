import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { motion, radius, spacing, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type CardTone = 'default' | 'accent' | 'calories' | 'water' | 'workouts';
const TONE_BG = { accent: 'accentSoft', calories: 'caloriesSoft', water: 'waterSoft', workouts: 'workoutsSoft' } as const;
const TONE_EDGE = { default: 'border', accent: 'border', calories: 'caloriesEdge', water: 'border', workouts: 'border' } as const;

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Elevation 2 instead of 1 (a card on a card, or inside a sheet). */
  raised?: boolean;
  padded?: boolean;
  /** Tinted surface for a key card: the accent or a category (calories, water, workouts). */
  tone?: CardTone;
  /** Quick fade-in on mount (kept short and un-staggered on purpose). */
  enterIndex?: number;
  /** Animate size changes (rows added/removed inside). */
  animateLayout?: boolean;
  haptics?: boolean;
  /** Thin 1 px outline (a darker shade of the card color) for a card that would blend into the background. */
  outlined?: boolean;
};

/** Surface card: elevation 1, radius lg, 16 padding, no shadow; no border unless `outlined`. */
export function Card({ children, onPress, onLongPress, style, raised, padded = true, tone = 'default', enterIndex, haptics, animateLayout, outlined }: Props) {
  const { c } = useTheme();
  const base: ViewStyle = {
    backgroundColor: tone !== 'default' ? c[TONE_BG[tone]] : raised ? c.surfaceRaised : c.surface,
    borderRadius: radius.lg,
    padding: padded ? spacing.lg : 0,
    overflow: 'hidden',
    ...(outlined ? { borderWidth: 1, borderColor: c[TONE_EDGE[tone]] } : null),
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
    <Animated.View entering={enterIndex === undefined ? undefined : FadeIn.duration(motion.base)} layout={animateLayout ? LinearTransition.duration(motion.base) : undefined}>
      {body}
    </Animated.View>
  );
}

/** Quick fade-in wrapper for any block (same motion as Card enterIndex). */
export function Enter({ children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={style} entering={FadeIn.duration(motion.base)}>
      {children}
    </Animated.View>
  );
}

/** Section header: title on the left, optional action on the right. Not a card — plain text on the background. */
export function SectionHeader({ title, action, onAction, right }: { title: string; action?: string; onAction?: () => void; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: spacing.xxl }}>
      <Text size="lg" weight="semibold" style={{ flexShrink: 1 }} numberOfLines={1}>
        {title}
      </Text>
      {right}
      {action && onAction ? (
        <Text size="sm" weight="semibold" color="accent" onPress={onAction} suppressHighlighting accessibilityRole="button" style={{ paddingVertical: spacing.xs }}>
          {action}
        </Text>
      ) : null}
    </View>
  );
}
