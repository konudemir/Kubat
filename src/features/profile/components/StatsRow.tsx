import { View } from 'react-native';

import { Card, MetricTile } from '@/components';
import { spacing, type ColorTokens } from '@/theme';

export type ProfileStat = {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  subColor?: keyof ColorTokens;
};

/** Four stats in a 2×2 grid on one card — each a single clear number. */
export function StatsRow({ stats }: { stats: ProfileStat[] }) {
  const rows = [stats.slice(0, 2), stats.slice(2, 4)];
  return (
    <Card style={{ gap: spacing.lg }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.lg }}>
          {r.map((s) => (
            <MetricTile key={s.label} label={s.label} value={s.value} unit={s.unit} sub={s.sub} subColor={s.subColor} />
          ))}
        </View>
      ))}
    </Card>
  );
}
