import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Label, Legend, LineChart, MetricTile, Num, SkeletonList, Text } from '@/components';
import { MeasurementsChart } from '@/features/body/components/MeasurementsChart';
import { useWeighIns } from '@/features/diet/api/queries';
import { useCreatineMarker } from '@/features/creatine/useCreatineMarker';
import { dailyWeights, movingAverage } from '@/features/diet/logic/weight';
import { formatShortDate, fromDay, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { bodyStats } from '../logic/aggregate';
import { goalProjection, projectionLine } from '../logic/projection';
import { ProjectionNote } from './ProjectionNote';
import { t } from '@/lib/i18n';

/** Progress → Body: weight trend with 7-day average and start/current/change. */
export function BodySection({ start, end }: { start: string; end: string }) {
  const unit = useSettings((s) => s.units.weight);
  const q = useWeighIns();
  const daily = useMemo(() => dailyWeights(q.data ?? []), [q.data]);
  const ma = useMemo(() => movingAverage(daily), [daily]);
  const creatineMarker = useCreatineMarker();
  const stats = bodyStats(daily, start, end);
  const goalKg = useSettings((s) => s.body.goalWeightKg);
  const ref = today();
  const projection = useMemo(() => goalProjection(daily, goalKg, ref), [daily, goalKg, ref]);
  const line = projectionLine(projection, goalKg, ref).map((p) => ({ x: fromDay(p.date).getTime(), y: weightToDisplay(p.weight_kg, unit) }));
  const pts = (list: { date: string; weight_kg: number }[]) =>
    list.filter((p) => p.date >= start && p.date <= end).map((p) => ({ x: fromDay(p.date).getTime(), y: weightToDisplay(p.weight_kg, unit) }));
  const w = (kg: number) => trimNumber(weightToDisplay(kg, unit), 1);

  if (q.isLoading && daily.length === 0) return <SkeletonList rows={2} />;
  if (daily.length === 0) {
    return (
      <View style={{ gap: spacing.lg }}>
        <Card>
          <EmptyState icon="weight" title={t('No weigh-ins yet')} message={t('Log your weight a few times a week to see your trend.')} action={t('Log weight')} onAction={() => router.push('/diet/weight')} />
        </Card>
        <MeasurementsChart start={start} end={end} />
      </View>
    );
  }
  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }}>
        <View>
          <Label>{t('Current weight')}</Label>
          <Num value={stats ? w(stats.current) : '—'} unit={stats ? unit : undefined} size="xl" />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.lg }}>
          <MetricTile label={t('Start of range')} value={stats ? w(stats.start) : '—'} unit={stats ? unit : undefined} />
          <MetricTile label={t('Change')} value={stats ? `${stats.change > 0 ? '+' : ''}${w(stats.change)}` : '—'} unit={stats ? unit : undefined} />
        </View>
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('Weight trend')}</Text>
        <LineChart
          markers={creatineMarker}
          height={200}
          tooltipSeries={1}
          series={[
            { points: pts(daily), color: 'textMuted', dots: true, line: false },
            { points: pts(ma), color: 'text' },
            ...(end === ref && line.length ? [{ points: line, color: 'textSecondary' as const, dashed: true, width: 1.5 }] : []),
          ]}
          formatY={(v) => trimNumber(v, 1)}
          formatX={(x) => formatShortDate(new Date(x))}
          formatTooltip={(p) => `${trimNumber(p.y, 1)} ${unit} · ${formatShortDate(new Date(p.x))}`}
          emptyText={t('Log at least two weigh-ins in this range')}
        />
        <Legend
          items={[
            { label: t('Weigh-ins'), color: 'textMuted' },
            { label: t('7-day average'), color: 'text' },
            ...(end === ref && line.length ? [{ label: t('Projection'), color: 'textSecondary' as const }] : []),
          ]}
        />
        <ProjectionNote projection={projection} goalKg={goalKg} unit={unit} />
        <Button title={t('Log weight')} icon="plus" variant="secondary" small onPress={() => router.push('/diet/weight')} />
      </Card>
      <MeasurementsChart start={start} end={end} />
    </View>
  );
}
