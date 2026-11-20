import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Button, Card, Label, PressableScale, Sparkline, Text } from '@/components';
import { useSettings } from '@/lib/settings';
import { lengthToDisplay, lengthUnitFor } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { formatMeasure, useMeasurements } from '../api';
import { summarize } from '../logic/measurements';
import { MEASURES } from '../types';

/** Profile → Body: latest value, change since last entry and a sparkline per measurement. */
export function BodyCard({ enterIndex }: { enterIndex?: number }) {
  const { c } = useTheme();
  const unit = lengthUnitFor(useSettings((s) => s.units.weight));
  const q = useMeasurements();
  const sums = useMemo(() => MEASURES.map((m) => ({ m, s: summarize(q.data ?? [], m.key) })), [q.data]);
  const any = sums.some((x) => x.s);
  return (
    <Card enterIndex={enterIndex} style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Label style={{ flex: 1 }}>Body</Label>
        <Button title="Log" icon="add" small variant="ghost" onPress={() => router.push('/body/log')} />
      </View>
      {!any ? (
        <View style={{ gap: spacing.sm }}>
          <Text size="sm" color="textSecondary">
            Track waist, chest, arms and more — progress the scale doesn’t show.
          </Text>
          <Button title="Log measurements" icon="body-outline" variant="secondary" onPress={() => router.push('/body/log')} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {sums.filter((x) => x.s).map(({ m, s }) => (
            <PressableScale
              key={m.key}
              onPress={() => router.push({ pathname: '/body/[key]', params: { key: m.key } })}
              style={{ width: '48.5%', flexGrow: 1, borderRadius: radius.lg, backgroundColor: c.surfaceRaised, padding: spacing.md, gap: 2, minHeight: 92 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name={m.icon} size={14} color={c.accent} />
                <Text size="xs" weight="semibold" color="textSecondary" style={{ flex: 1 }}>
                  {m.label}
                </Text>
              </View>
              {s ? (
                <>
                  <Text size="lg" weight="heavy" tabular numberOfLines={1}>
                    {formatMeasure(s.latest, m.kind, unit)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <Text size="xs" color={s.change === null || s.change === 0 ? 'textMuted' : 'accent'}>
                      {s.change === null ? 'first entry' : formatMeasure(s.change, m.kind, unit, true)}
                    </Text>
                    <Sparkline values={s.series.slice(-12).map((p) => (m.kind === 'length' ? lengthToDisplay(p.value, unit) : p.value))} width={56} height={22} />
                  </View>
                </>
              ) : (
                <Text size="sm" color="textMuted">
                  —
                </Text>
              )}
            </PressableScale>
          ))}
        </View>
      )}
      {any && sums.some((x) => !x.s) ? (
        <Text size="xs" color="textMuted">
          Not tracked yet: {sums.filter((x) => !x.s).map((x) => x.m.label.toLowerCase()).join(', ')}
        </Text>
      ) : null}
    </Card>
  );
}
