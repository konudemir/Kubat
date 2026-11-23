import { useState } from 'react';
import { View } from 'react-native';

import { IconButton, Text } from '@/components';
import { monthGrid, monthNameLong, today, weekdayInitials } from '@/lib/dates';
import { radius, spacing, useTheme } from '@/theme';
import { heatLevel } from '../logic/aggregate';
import { t, tp } from '@/lib/i18n';

const ALPHA = [0, 0.25, 0.5, 0.75, 1];

/** Month calendar heatmap: accent intensity by training volume per day. */
export function WorkoutHeatmap({ volume }: { volume: ReadonlyMap<string, number> }) {
  const { c } = useTheme();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const weeks = monthGrid(ym.y, ym.m);
  const monthDays = weeks.flat().filter((d): d is string => !!d);
  const vals = monthDays.map((d) => volume.get(d) ?? 0).filter((v) => v > 0);
  const max = Math.max(0, ...vals);
  const min = vals.length > 1 ? Math.min(...vals) : 0;
  const count = monthDays.filter((d) => (volume.get(d) ?? 0) > 0).length;
  const tv = today();
  const shift = (n: number) => {
    const d = new Date(ym.y, ym.m + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="chevron-left" size={18} onPress={() => shift(-1)} label={t('Previous month')} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text weight="bold">
            {monthNameLong(ym.m)} {ym.y}
          </Text>
          <Text size="xs" color="textSecondary">
            {tp(count, '{n} workout day', '{n} workout days')}
          </Text>
        </View>
        <IconButton icon="chevron-right" size={18} onPress={() => shift(1)} disabled={isCurrent} label={t('Next month')} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        {weekdayInitials().map((d, i) => (
          <Text key={i} size="xs" color="textMuted" align="center" style={{ flex: 1 }}>
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((w, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.xs }}>
          {w.map((d, j) => {
            const lvl = d ? heatLevel(volume.get(d) ?? 0, max, min) : 0;
            return (
              <View
                key={j}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: radius.sm,
                  backgroundColor: d ? c.surfaceRaised : c.transparent,
                  borderWidth: d === tv ? 1.5 : 0,
                  borderColor: c.workouts,
                  overflow: 'hidden',
                }}>
                {lvl > 0 ? <View style={{ flex: 1, backgroundColor: c.workouts, opacity: ALPHA[lvl] }} /> : null}
              </View>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs }}>
        <Text size="xs" color="textMuted">
          {t('Less')}
        </Text>
        {ALPHA.map((a, i) => (
          <View key={i} style={{ width: spacing.md, height: spacing.md, borderRadius: radius.sm / 2, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
            {a ? <View style={{ flex: 1, backgroundColor: c.workouts, opacity: a }} /> : null}
          </View>
        ))}
        <Text size="xs" color="textMuted">
          {t('More')}
        </Text>
      </View>
    </View>
  );
}
