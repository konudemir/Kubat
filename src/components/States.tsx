import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, View, type DimensionValue } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

export function EmptyState({
  icon,
  title,
  message,
  action,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  action?: string;
  onAction?: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={30} color={c.accent} />
      </View>
      <Text weight="semibold" size="lg" align="center">
        {title}
      </Text>
      {message ? (
        <Text color="textSecondary" align="center" style={{ maxWidth: 300 }}>
          {message}
        </Text>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} style={{ marginTop: spacing.sm }} /> : null}
    </View>
  );
}

/** Pulsing placeholder block for loading states. */
export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: DimensionValue; style?: object }) {
  const { c } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ height, width, borderRadius: radius.sm, backgroundColor: c.surfaceRaised, opacity }, style]} />;
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <View style={{ gap: spacing.md }}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={64} />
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
