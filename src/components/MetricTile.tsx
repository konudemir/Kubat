import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Label, Text } from './Text';

/** Small stat block: muted label, big tabular number, optional sub line. */
export function MetricTile({
  label,
  value,
  unit,
  sub,
  subColor = 'textSecondary',
  style,
  framed = true,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  subColor?: keyof ColorTokens;
  style?: StyleProp<ViewStyle>;
  framed?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View
      style={[
        { flex: 1, gap: 2 },
        framed && { backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.border, paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
        style,
      ]}>
      <Label numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ letterSpacing: 0.3 }}>
        {label}
      </Label>
      <Text size="xl" weight="heavy" tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text size="xs" color="textSecondary">{` ${unit}`}</Text> : null}
      </Text>
      {sub ? (
        <Text size="xs" color={subColor} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
}
