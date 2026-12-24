import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Label, LineChart, ListItem, MetricTile, Screen } from '@/components';
import { deleteMeasurement, formatMeasure, saveMeasurements, useMeasurements } from '@/features/body/api';
import { summarize } from '@/features/body/logic/measurements';
import { measureInfo, type MeasureKey } from '@/features/body/types';
import { confirm } from '@/lib/confirm';
import { formatDayLabel, formatShortDate, fromDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { lengthToDisplay, lengthUnitFor, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { localeTag, t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** One measurement: latest, change, chart, history (delete clears just this value). */
export default function MeasurementDetail() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const info = measureInfo(key);
  const unit = lengthUnitFor(useSettings((s) => s.units.weight));
  const q = useMeasurements();
  const rows = useMemo(() => q.data ?? [], [q.data]);
  const sum = info ? summarize(rows, info.key) : null;
  if (!info) return <EmptyState icon="help" title={t('Unknown measurement')} />;
  const k = info.key as MeasureKey;
  const disp = (v: number) => (info.kind === 'length' ? lengthToDisplay(v, unit) : v);
  const fmt = (v: number, signed = false) => formatMeasure(v, info.kind, unit, signed);
  const first = sum?.series[0];

  const removeValue = async (date: string) => {
    if (!(await confirm(t('Delete {what} for {day}?', { what: info.label.toLocaleLowerCase(localeTag()), day: formatDayLabel(date) }), '', t('Delete')))) return;
    const row = rows.find((r) => r.date === date);
    if (!row) return;
    const others = (['waist_cm', 'chest_cm', 'hips_cm', 'arms_cm', 'thighs_cm', 'neck_cm', 'body_fat_pct'] as MeasureKey[]).filter((x) => x !== k && row[x] !== null);
    if (others.length) saveMeasurements(date, { [k]: null }, rows);
    else deleteMeasurement(row.id);
  };

  return (
    <>
      <Stack.Screen options={{ title: info.label }} />
      <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        {!sum ? (
          <Card>
            <EmptyState icon={info.icon} title={t('No {what} yet', { what: info.label.toLocaleLowerCase(localeTag()) })} message={t('Log it to start tracking the trend.')} action={t('Log measurements')} onAction={() => router.push('/body/log')} />
          </Card>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <MetricTile label={t('Latest')} value={fmt(sum.latest)} sub={formatDayLabel(sum.latestDate)} />
              <MetricTile label={t('Change')} value={sum.change === null ? '—' : fmt(sum.change, true)} />
              <MetricTile label={t('Overall')} value={first && first.date !== sum.latestDate ? fmt(sum.latest - first.value, true) : '—'} />
            </View>
            <Card style={{ gap: spacing.md }}>
              <Label>{t('Trend')}</Label>
              <LineChart
                series={[{ points: sum.series.map((p) => ({ x: fromDay(p.date).getTime(), y: disp(p.value) })), color: 'text', dots: true, fill: true, width: 3 }]}
                formatY={(v) => trimNumber(v, 1)}
                formatX={(x) => formatShortDate(new Date(x))}
                formatTooltip={(p) => `${trimNumber(p.y, 1)} ${info.kind === 'length' ? unit : '%'} · ${formatShortDate(new Date(p.x))}`}
                emptyText={t('Log it twice to see a trend')}
              />
            </Card>
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              {[...sum.series].reverse().map((p) => (
                <ListItem
                  key={p.date}
                  title={fmt(p.value)}
                  subtitle={formatDayLabel(p.date)}
                  chevron={false}
                  onPress={() => router.push({ pathname: '/body/log', params: { date: p.date } })}
                  right={<IconButton icon="trash" color="textSecondary" size={18} onPress={() => void removeValue(p.date)} label={t('Delete')} />}
                />
              ))}
            </Card>
          </>
        )}
        <Button title={t('Log measurements')} icon="plus" variant="secondary" onPress={() => router.push('/body/log')} />
      </Screen>
    </>
  );
}
