import { Ionicons } from '@expo/vector-icons';
import { ScrollView, View } from 'react-native';

import { AnimatedNumber, Label, Text } from '@/components';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';

export type ProfileStat = {
  label: string;
  value: number;
  decimals?: number;
  unit?: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: keyof ColorTokens;
  sub?: string;
  subColor?: keyof ColorTokens;
};

/** Horizontally scrollable stat cards (numbers count up on first load). */
export function StatsRow({ stats }: { stats: ProfileStat[] }) {
  const { c } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
      {stats.map((s) => (
        <View
          key={s.label}
          style={{
            width: 142,
            backgroundColor: c.surface,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: c.border,
            padding: spacing.lg,
            gap: spacing.xs,
            elevation: 6,
            shadowColor: c.black,
            shadowOpacity: 0.18,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
          }}>
          <View style={{ width: 30, height: 30, borderRadius: radius.md, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={s.icon} size={17} color={c[s.tint]} />
          </View>
          <Text numberOfLines={1}>
            <AnimatedNumber value={s.value} size="xxl" weight="heavy" format={(n) => (s.decimals ? n.toFixed(s.decimals) : String(Math.round(n)))} />
            {s.unit ? <Text size="xs" color="textSecondary">{` ${s.unit}`}</Text> : null}
          </Text>
          <Label numberOfLines={1}>{s.label}</Label>
          {s.sub ? (
            <Text size="xs" color={s.subColor ?? 'textSecondary'} numberOfLines={1}>
              {s.sub}
            </Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}
