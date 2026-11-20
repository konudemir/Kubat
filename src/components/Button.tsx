import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, touch, useTheme } from '@/theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  large?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, large, small, style, testID }: Props) {
  const { c } = useTheme();
  const bg = { primary: c.accent, secondary: c.surfaceRaised, ghost: c.transparent, danger: c.dangerSoft }[variant];
  const bgPressed = { primary: c.accentPressed, secondary: c.border, ghost: c.accentSoft, danger: c.dangerSoft }[variant];
  const fg = { primary: 'onAccent', secondary: 'text', ghost: 'accent', danger: 'danger' } as const;
  const height = large ? touch.large : small ? 36 : touch.min + 4;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height,
          borderRadius: radius.md,
          backgroundColor: pressed ? bgPressed : bg,
          paddingHorizontal: small ? spacing.md : spacing.lg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? c.onAccent : c.accent} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon ? <Ionicons name={icon} size={small ? 16 : 20} color={c[fg[variant]]} /> : null}
          <Text weight="semibold" size={small ? 'sm' : large ? 'lg' : 'md'} color={fg[variant]}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  color?: 'text' | 'accent' | 'danger' | 'textSecondary' | 'warning' | 'onAccent';
  size?: number;
  filled?: boolean;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, color = 'text', size = 22, filled, label, disabled, style }: IconButtonProps) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? icon}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: touch.min,
          height: touch.min,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: filled ? c.accent : pressed ? c.accentSoft : c.transparent,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}>
      <Ionicons name={icon} size={size} color={c[color]} />
    </Pressable>
  );
}
