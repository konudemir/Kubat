import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { control, font, icon as iconSize, leading, radius, spacing, useTheme } from '@/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { t } from '@/lib/i18n';

/** Empty state: muted icon, one plain line, optional secondary CTA. */
export function EmptyState({
  icon,
  title,
  message,
  action,
  onAction,
  compact,
}: {
  icon: IconName;
  title: string;
  message?: string;
  action?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: compact ? spacing.lg : spacing.xxl, paddingHorizontal: spacing.lg, gap: spacing.sm }}>
      <Icon name={icon} size={iconSize.lg} tone="textMuted" />
      <Text weight="semibold" align="center">
        {title}
      </Text>
      {message ? (
        <Text color="textSecondary" align="center" size="sm">
          {message}
        </Text>
      ) : null}
      {action && onAction ? <Button title={action} variant="secondary" onPress={onAction} small style={{ marginTop: spacing.xs }} /> : null}
    </View>
  );
}

/** Pulsing placeholder block (loading). Heights match the type scale via `line`. */
export function Skeleton({
  height,
  line,
  width = '100%',
  style,
  round,
}: {
  height?: number;
  /** Size of the text this block stands in for. */
  line?: keyof typeof font;
  width?: DimensionValue;
  style?: StyleProp<ViewStyle>;
  round?: boolean;
}) {
  const { c } = useTheme();
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  const h = height ?? (line ? font[line] : font.md);
  const v = line ? (leading[line] - font[line]) / 2 : 0;
  return <Animated.View style={[{ height: h, marginVertical: v, width, borderRadius: round ? radius.pill : radius.sm / 2, backgroundColor: c.surfaceRaised }, anim, style]} />;
}

/** Skeleton for a card that holds a list of rows (title + subtitle + value), matching ListItem. */
export function SkeletonRows({ rows = 3, card = true }: { rows?: number; card?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={card ? { backgroundColor: c.surface, borderRadius: radius.lg, paddingHorizontal: spacing.lg } : undefined}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ minHeight: control.lg, paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Skeleton line="md" width="55%" />
            <Skeleton line="sm" width="35%" />
          </View>
          <Skeleton line="sm" width={48} />
        </View>
      ))}
    </View>
  );
}

/** Generic loading list: a few cards of rows (kept for screens without a dedicated skeleton). */
export function SkeletonList({ rows = 4 }: { rows?: number; height?: number }) {
  return <SkeletonRows rows={rows} />;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="cloud-off"
      title={t('Couldn’t load')}
      message={error instanceof Error ? error.message : String(error)}
      action={onRetry ? t('Retry') : undefined}
      onAction={onRetry}
    />
  );
}
