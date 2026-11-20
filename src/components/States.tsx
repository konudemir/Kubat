import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { radius, spacing, useTheme } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

/** Friendly empty state: icon bubble, one line, optional CTA. */
export function EmptyState({
  icon,
  title,
  message,
  action,
  onAction,
  compact,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  action?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: compact ? spacing.lg : spacing.xxl, gap: spacing.sm }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs }}>
        <Ionicons name={icon} size={28} color={c.accent} />
      </View>
      <Text weight="bold" size="lg" align="center">
        {title}
      </Text>
      {message ? (
        <Text color="textSecondary" align="center" size="sm" style={{ maxWidth: 300 }}>
          {message}
        </Text>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} small style={{ marginTop: spacing.sm }} /> : null}
    </View>
  );
}

/** Pulsing placeholder block for loading states. */
export function Skeleton({ height = 16, width = '100%', style, round }: { height?: number; width?: DimensionValue; style?: StyleProp<ViewStyle>; round?: boolean }) {
  const { c } = useTheme();
  const o = useSharedValue(0.45);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, width, borderRadius: round ? radius.pill : radius.md, backgroundColor: c.surfaceRaised }, anim, style]} />;
}

/** Card-shaped skeleton rows. */
export function SkeletonList({ rows = 4, height = 72 }: { rows?: number; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ borderRadius: radius.card, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: spacing.lg, gap: spacing.sm, height }}>
          <Skeleton height={14} width="55%" />
          <Skeleton height={10} width="80%" />
        </View>
      ))}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="Couldn't load"
      message={error instanceof Error ? error.message : String(error)}
      action={onRetry ? 'Retry' : undefined}
      onAction={onRetry}
    />
  );
}
