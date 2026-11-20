import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

type Props = {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  raised?: boolean;
  padded?: boolean;
};

export function Card({ children, onPress, onLongPress, style, raised, padded = true }: Props) {
  const { c } = useTheme();
  const base: ViewStyle = {
    backgroundColor: raised ? c.surfaceRaised : c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: padded ? spacing.lg : 0,
  };
  if (!onPress && !onLongPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [base, pressed && { backgroundColor: c.surfaceRaised }, style]}>
      {children}
    </Pressable>
  );
}
