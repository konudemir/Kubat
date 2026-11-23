import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Input, Label, Row, Screen, SkeletonList, Text } from '@/components';
import { decodePoints, deleteRun, updateRun, useRun } from '@/features/runs/api';
import { RouteMap } from '@/features/runs/components/RouteMap';
import { StatTile } from '@/features/runs/components/StatTile';
import { computeSplits, decodePolyline, formatPace, pace, type GeoPoint } from '@/features/runs/logic/geo';
import { confirm } from '@/lib/confirm';
import { formatDateTime, formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { distanceToDisplay, metersPerUnit } from '@/lib/units';
import { control, radius, spacing, touch, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

/** Run summary / detail: route map, stats, splits. */
export default function RunDetail() {
  const { c } = useTheme();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const unit = useSettings((s) => s.units.distance);
  const q = useRun(id);
  const run = q.data?.[0];
  const [title, setTitle] = useState('');
  useEffect(() => {
    if (run) setTitle(run.title);
  }, [run?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fresh) toast.success(t('Activity saved'));
  }, [fresh]);

  const points = useMemo(() => decodePoints(run?.points), [run?.points]);
  const segments = useMemo<GeoPoint[][]>(() => {
    if (!points.length) return run?.polyline ? [decodePolyline(run.polyline)] : [];
    const bySeg = new Map<number, GeoPoint[]>();
    for (const p of points) bySeg.set(p.seg, [...(bySeg.get(p.seg) ?? []), p]);
    return [...bySeg.values()];
  }, [points, run?.polyline]);
  const unitM = metersPerUnit(unit);
  const splits = useMemo(() => (points.length ? computeSplits(points, unitM) : []), [points, unitM]);

  if (q.isLoading) return <Screen><SkeletonList /></Screen>;
  if (!run) return <Screen><EmptyState icon="map" title={t('Activity not found')} /></Screen>;

  const dist = Number(run.distance_m);
  const fastest = splits.filter((s) => s.distance_m >= unitM * 0.99).reduce((m, s) => Math.min(m, s.duration_s), Infinity);

  return (
    <>
      <Stack.Screen
        options={{
          title: run.activity_type === 'walk' ? t('Walk') : t('Run'),
          headerRight: () => (
            <IconButton
              icon="trash"
              color="danger"
              onPress={async () => {
                if (await confirm(t('Delete activity?'), run.title, t('Delete'))) {
                  deleteRun(run.id);
                  router.back();
                }
              }}
            />
          ),
        }}
      />
      <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        <RouteMap segments={segments} style={{ height: control.lg * 5 }} />
        <Input value={title} onChangeText={setTitle} onEndEditing={() => title.trim() && title !== run.title && updateRun(run, { title: title.trim() })} />
        <Text color="textSecondary">{formatDateTime(run.started_at)}</Text>
        <Card style={{ gap: spacing.lg }}>
          <Row>
            <StatTile label={t('Distance')} value={distanceToDisplay(dist, unit).toFixed(2)} unit={unit} />
            <StatTile label={t('Time')} value={formatDuration(run.duration_seconds)} />
          </Row>
          <Row>
            <StatTile label={t('Avg pace')} value={formatPace(pace(run.duration_seconds, dist, unitM))} unit={`/${unit}`} />
            <StatTile label={t('Elevation')} value={run.elevation_gain_m === null ? '—' : String(Math.round(Number(run.elevation_gain_m)))} unit={t('m gain')} />
          </Row>
          {run.elapsed_seconds > run.duration_seconds + 30 ? (
            <Text size="xs" color="textMuted" align="center">
              {t('Elapsed {time} incl. pauses', { time: formatDuration(run.elapsed_seconds) })}
            </Text>
          ) : null}
        </Card>
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('Splits (per {unit})', { unit })}</Label>
          {splits.length === 0 ? (
            <Text color="textSecondary">{t('Too short for splits.')}</Text>
          ) : (
            splits.map((s) => {
              const p = (s.duration_s / s.distance_m) * unitM;
              const w = Math.max(0.15, Math.min(1, (Math.min(...splits.map((x) => (x.duration_s / x.distance_m) * unitM)) / p)));
              return (
                <Row key={s.index}>
                  <Text style={{ width: touch.min }} color="textSecondary">
                    {s.distance_m >= unitM * 0.99 ? s.index : distanceToDisplay(s.distance_m, unit).toFixed(2)}
                  </Text>
                  <View style={{ flex: 1, height: spacing.xl, justifyContent: 'center' }}>
                    <View style={{ width: `${w * 100}%`, height: spacing.md, borderRadius: radius.pill, backgroundColor: s.duration_s === fastest ? c.workouts : c.workoutsSoft }} />
                  </View>
                  <Text weight="semibold" style={{ width: control.lg, textAlign: 'right' }}>
                    {formatPace(p)}
                  </Text>
                </Row>
              );
            })
          )}
        </Card>
        <Button title={t('Back to runs')} variant="secondary" onPress={() => router.dismissTo('/run')} />
      </Screen>
    </>
  );
}
