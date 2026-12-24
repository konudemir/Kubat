import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';

import { haptic } from '@/lib/haptics';
import { control, icon as iconSize, motion, radius, spacing, touch, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { Pressable } from './Pressable';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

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

const HEIGHT = { small: control.sm, normal: control.md, large: control.lg } as const;

/**
 * Button. Primary = the one accent action on a screen (light haptic).
 * Secondary = neutral surface. Ghost = text-only accent. Danger = destructive.
 */
export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, large, small, style, testID }: Props) {
  const { c } = useTheme();
  const bg = { primary: c.accent, secondary: c.surfaceRaised, ghost: c.transparent, danger: c.dangerSoft }[variant];
  const fg = { primary: 'onAccent', secondary: 'text', ghost: 'accent', danger: 'danger' } as const;
  const height = large ? HEIGHT.large : small ? HEIGHT.small : HEIGHT.normal;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading) }}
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
          minHeight: height,
          borderRadius: radius.md,
          backgroundColor: bg,
          paddingHorizontal: small ? spacing.md : spacing.xl,
          paddingVertical: spacing.xs,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? c.onAccent : c.accent} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon ? <Icon name={icon} size={small ? iconSize.sm : iconSize.md} color={c[fg[variant]]} /> : null}
          <Text weight="semibold" size={small ? 'sm' : 'md'} color={fg[variant]} numberOfLines={1} style={{ flexShrink: 1 }}>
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
  color?: 'text' | 'accent' | 'danger' | 'textSecondary' | 'textMuted' | 'warning' | 'onAccent';
  size?: number;
  /** Accent circle (the single primary action, e.g. the + button). */
  filled?: boolean;
  /** Neutral round surface background. */
  soft?: boolean;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 44 dp round icon button. Pressed = surfaceRaised highlight. */
export function IconButton({ icon, onPress, color = 'text', size = iconSize.md, filled, soft, label, disabled, style }: IconButtonProps) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? icon}
      onPress={onPress}
      disabled={disabled}
      hitSlop={spacing.xs}
      style={({ pressed }) => [
        {
          width: touch.min,
          height: touch.min,
          borderRadius: radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: filled ? c.accent : pressed || soft ? c.surfaceRaised : c.transparent,
          opacity: disabled ? 0.4 : pressed && filled ? motion.pressedOpacity : 1,
        },
        style,
      ]}>
      <Icon name={icon} size={size} color={filled ? c.onAccent : c[color]} />
    </Pressable>
  );
}
