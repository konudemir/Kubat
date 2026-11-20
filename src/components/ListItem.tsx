import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { spacing, touch, useTheme } from '@/theme';
import { Text } from './Text';

/** Settings-style list row. */
export function ListItem({
  title,
  subtitle,
  value,
  icon,
  onPress,
  onLongPress,
  right,
  danger,
  chevron = !!onPress,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  onLongPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  chevron?: boolean;
}) {
  const { c } = useTheme();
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
        backgroundColor: pressed ? c.surfaceRaised : c.transparent,
      })}>
      {icon ? <Ionicons name={icon} size={22} color={danger ? c.danger : c.accent} /> : null}
      <View style={{ flex: 1 }}>
        <Text color={danger ? 'danger' : 'text'} weight="medium">
          {title}
        </Text>
        {subtitle ? (
          <Text size="sm" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text color="textSecondary">{value}</Text> : null}
      {right}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={c.textMuted} /> : null}
    </Pressable>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border }} />;
}
