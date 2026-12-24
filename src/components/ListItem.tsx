import { StyleSheet, View } from 'react-native';

import { control, icon as iconSize, motion, spacing, useTheme, type ColorTokens } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { Pressable } from './Pressable';

/**
 * Plain list row: optional neutral icon, title/subtitle, value, chevron.
 * Pressed = dims (motion.pressedOpacity). Use inside a Card or a plain list
 * with <Divider inset />.
 */
export function ListItem({
  title,
  subtitle,
  value,
  icon,
  iconTone,
  onPress,
  onLongPress,
  right,
  danger,
  chevron = !!onPress,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: IconName;
  /** Icon color (default textSecondary). Use `accent` only for the key row. */
  iconTone?: keyof ColorTokens;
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
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({
        minHeight: control.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        opacity: pressed ? motion.pressedOpacity : 1,
      })}>
      {icon ? <Icon name={icon} size={iconSize.md} color={danger ? c.danger : c[iconTone ?? 'textSecondary']} /> : null}
      <View style={{ flex: 1 }}>
        <Text color={danger ? 'danger' : 'text'} weight="medium" numberOfLines={2}>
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
      {chevron ? <Icon name="chevron-right" size={iconSize.sm} color={c.textMuted} /> : null}
    </Pressable>
  );
}

/** Hairline divider. `inset` lines up with row text after an icon. */
export function Divider({ inset }: { inset?: boolean }) {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginLeft: inset ? iconSize.md + spacing.md : 0 }} />;
}

/** Rows separated by hairline dividers (no dividers before the first / after the last). */
export function Rows({ children, inset }: { children: React.ReactNode; inset?: boolean }) {
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean) as React.ReactNode[];
  return (
    <View>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <Divider inset={inset} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
}
