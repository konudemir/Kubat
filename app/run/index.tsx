import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { BarChart, Button, Card, EmptyState, Label, Row, Screen, Segmented, SkeletonList, Spacer, Text } from '@/components';
import { useRuns } from '@/features/runs/api';
import { MiniRoute } from '@/features/runs/components/MiniRoute';
import { formatPace, pace } from '@/features/runs/logic/geo';
import { activeSeconds, useRunStore, type ActivityType } from '@/features/runs/state/run';
import { getPermissionState } from '@/features/runs/tracking';
import { useTick } from '@/features/workouts/components/Timers';
import { addDays, formatDateTime, formatDuration, formatDurationShort, formatShortDate, fromDay, startOfWeek, toDay, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { distanceToDisplay, metersPerUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

export default function RunsHome() {
  const unit = useSettings((s) => s.units.distance);
  const run = useRunStore();
  const runs = useRuns();
  useTick(1000);

  const weeks = useMemo(() => {
    const thisWeek = startOfWeek(today());
    return Array.from({ length: 6 }, (_, i) => {
      const start = addDays(thisWeek, -7 * (5 - i));
      const end = addDays(start, 6);
      const meters = (runs.data ?? []).filter((r) => {
        const d = toDay(new Date(r.started_at));
        return d >= start && d <= end;
      }).reduce((s, r) => s + Number(r.distance_m), 0);
      return { start, meters };
    });
  }, [runs.data]);
  const thisWeek = weeks[weeks.length - 1];

  const start = async () => {
    const perm = await getPermissionState();
    if (!perm.foreground || !perm.background) router.push('/run/permissions');
    else router.push('/run/active');
  };

  return (
    <Screen onRefresh={() => runs.refetch()} refreshing={runs.isRefetching}>
      <Stack.Screen options={{ title: t('Runs') }} />
      {run.status !== 'idle' ? (
        <Card tone="workouts" onPress={() => router.push('/run/active')} style={{ gap: spacing.xs }}>
          <Row>
            <Text weight="semibold" color="workouts">
              {run.status === 'paused' ? t('Paused') : t('Recording')} · {run.activity === 'walk' ? t('Walk') : t('Run')}
            </Text>
            <Spacer />
            <Text weight="bold" tabular>
              {formatDuration(activeSeconds(run))}
            </Text>
          </Row>
          <Text size="lg" weight="bold">
            {distanceToDisplay(run.distance, unit).toFixed(2)} {unit}
          </Text>
          <Text size="sm" color="textSecondary">
            {t('Tap to open')}
          </Text>
        </Card>
      ) : (
        <Card style={{ gap: spacing.md }}>
          <Segmented<ActivityType>
            value={run.activity}
            onChange={run.setActivity}
            options={[
              { value: 'run', label: t('Run') },
              { value: 'walk', label: t('Walk') },
            ]}
          />
          <Button title={run.activity === 'walk' ? t('Start walk') : t('Start run')} icon="play" large onPress={start} />
        </Card>
      )}

      <Card style={{ gap: spacing.sm }}>
        <Row>
          <Label>{t('This week')}</Label>
          <Spacer />
          <Text weight="bold" size="lg">
            {distanceToDisplay(thisWeek.meters, unit).toFixed(1)} {unit}
          </Text>
        </Row>
        <BarChart
          height={120}
          bars={weeks.map((w, i) => ({ label: formatShortDate(fromDay(w.start)), value: distanceToDisplay(w.meters, unit), highlight: i === weeks.length - 1 }))}
          formatValue={(v) => v.toFixed(1)}
        />
      </Card>

      <Label>{t('History')}</Label>
      {runs.isLoading ? (
        <SkeletonList />
      ) : !runs.data?.length ? (
        <EmptyState icon="map" title={t('No runs yet')} message={t('Your runs and walks with route maps will show up here.')} />
      ) : (
        runs.data.map((r) => (
          <Card key={r.id} onPress={() => router.push({ pathname: '/run/[id]', params: { id: r.id } })}>
            <Row gap={spacing.md}>
              <MiniRoute polyline={r.polyline} />
              <View style={{ flex: 1 }}>
                <Text weight="bold">{r.title || (r.activity_type === 'walk' ? t('Walk') : t('Run'))}</Text>
                <Text size="sm" color="textSecondary">
                  {formatDateTime(r.started_at)}
                </Text>
                <Text size="sm" tabular>
                  <Text weight="bold" size="sm">
                    {distanceToDisplay(Number(r.distance_m), unit).toFixed(2)} {unit}
                  </Text>
                  {'  ·  '}
                  {formatDurationShort(r.duration_seconds)}
                  {'  ·  '}
                  {formatPace(pace(r.duration_seconds, Number(r.distance_m), metersPerUnit(unit)))} /{unit}
                </Text>
              </View>
            </Row>
          </Card>
        ))
      )}
    </Screen>
  );
}
