import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptic } from '@/lib/haptics';
import { radius, spacing, touch, useTheme } from '@/theme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  large?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Pill button with press-scale; primary buttons also give a light haptic. */
export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, large, small, style, testID }: Props) {
  const { c } = useTheme();
  const bg = { primary: c.accent, secondary: c.surfaceRaised, ghost: c.transparent, danger: c.dangerSoft }[variant];
  const fg = { primary: 'onAccent', secondary: 'text', ghost: 'accent', danger: 'danger' } as const;
  const height = large ? touch.large : small ? 36 : touch.min + 4;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={
        onPress
          ? () => {
              if (variant === 'primary') haptic.tap();
              onPress();
            }
          : undefined
      }
      disabled={disabled || loading}
      style={[
        {
          height,
          borderRadius: radius.pill,
          backgroundColor: bg,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: c.border,
          paddingHorizontal: small ? spacing.md : spacing.xl,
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
          <Text weight="semibold" size={small ? 'sm' : large ? 'lg' : 'md'} color={fg[variant]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

type IconButtonProps = {
  icon: IconName;
  onPress?: () => void;
  color?: 'text' | 'accent' | 'danger' | 'textSecondary' | 'warning' | 'onAccent';
  size?: number;
  filled?: boolean;
  /** Subtle round surface background. */
  soft?: boolean;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, onPress, color = 'text', size = 22, filled, soft, label, disabled, style }: IconButtonProps) {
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
          backgroundColor: filled ? c.accent : pressed ? c.accentSoft : soft ? c.surfaceRaised : c.transparent,
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
        style,
      ]}>
      <Ionicons name={icon} size={size} color={c[color]} />
    </Pressable>
  );
}
