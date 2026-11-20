import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { radius, spacing, touch, useTheme, type ColorTokens } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** Settings-style list row with an optional tinted icon tile. */
export function ListItem({
  title,
  subtitle,
  value,
  icon,
  tint,
  onPress,
  onLongPress,
  right,
  danger,
  chevron = !!onPress,
  tinted,
  bounce,
}: {
  /** Springy press-and-bounce (one-tap actions like re-logging a meal). */
  bounce?: boolean;
  /** Tint the icon tile background with the icon color. */
  tinted?: boolean;
  title: string;
  subtitle?: string;
  value?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Icon tile color (defaults to accent). */
  tint?: keyof ColorTokens;
  onPress?: () => void;
  onLongPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  chevron?: boolean;
}) {
  const { c } = useTheme();
  const color = danger ? c.danger : c[tint ?? 'accent'];
  const content = (
    <>
      {icon ? (
        <View style={{ width: 34, height: 34, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
          {tinted ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color, opacity: 0.16 }} /> : null}
          <Ionicons name={icon} size={19} color={color} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text color={danger ? 'danger' : 'text'} weight="medium" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text size="sm" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text color="textSecondary" size="sm" numberOfLines={1} style={{ maxWidth: '45%' }}>
          {value}
        </Text>
      ) : null}
      {right}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={c.textMuted} /> : null}
    </>
  );
  if (bounce) {
    return (
      <PressableScale
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={!onPress && !onLongPress}
        scaleTo={0.94}
        style={{ minHeight: touch.large, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}>
        {content}
      </PressableScale>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => ({
        minHeight: touch.large,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        opacity: pressed ? 0.75 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}>
      {content}
    </Pressable>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border }} />;
}
