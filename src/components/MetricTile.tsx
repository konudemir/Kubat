import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Label, Num, Text } from './Text';

/** Stat block: small muted label, one clear number with a smaller unit, optional sub line. */
export function MetricTile({
  label,
  value,
  unit,
  sub,
  subColor = 'textSecondary',
  style,
  framed = false,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  subColor?: keyof ColorTokens;
  style?: StyleProp<ViewStyle>;
  /** Own card background (default: sits on a card). */
  framed?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View style={[{ flex: 1, minWidth: 0 }, framed && { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.lg }, style]}>
      <Label numberOfLines={1}>{label}</Label>
      <Num value={value} unit={unit} size="lg" />
      {sub ? (
        <Text size="xs" color={subColor} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}
