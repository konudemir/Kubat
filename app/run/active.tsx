import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { haptic } from '@/lib/haptics';
import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ListItem, Row, Sheet, Text } from '@/components';
import { saveRun } from '@/features/runs/api';
import { RouteMap } from '@/features/runs/components/RouteMap';
import { StatTile } from '@/features/runs/components/StatTile';
import { currentPace, formatPace, pace, type GeoPoint } from '@/features/runs/logic/geo';
import { activeSeconds, flushRunState, useRunStore } from '@/features/runs/state/run';
import { ensureTrackingIfActive, maybeRefreshNotification, startTracking, stopTracking } from '@/features/runs/tracking';
import { useTick } from '@/features/workouts/components/Timers';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { distanceToDisplay, metersPerUnit } from '@/lib/units';
import { font, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

const KEEP_AWAKE_TAG = 'kubat-run';

export default function ActiveRun() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const run = useRunStore();
  const unit = useSettings((s) => s.units.distance);
  const keepAwake = useSettings((s) => s.keepAwakeOnRun);
  const setSettings = useSettings((s) => s.set);
  const [countdown, setCountdown] = useState<number | null>(run.status === 'idle' ? 3 : null);
  const [stopSheet, setStopSheet] = useState(false);
  useTick(1000);

  // Resume GPS after an app restart mid-run.
  useEffect(() => {
    if (run.status !== 'idle') void ensureTrackingIfActive().catch((e) => toast.error(t('GPS error. Check location access.')));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 3-2-1 countdown, then start recording.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      haptic.success();
      useRunStore.getState().begin(useRunStore.getState().activity);
      startTracking().catch((e) => {
        toast.error(t('Couldn’t start GPS: {error}', { error: e instanceof Error ? e.message : String(e) }));
        useRunStore.getState().reset();
        router.back();
      });
      return;
    }
    haptic.tap();
    const tv = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(tv);
  }, [countdown]);

  useEffect(() => {
    if (keepAwake) void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    else void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    return () => void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  }, [keepAwake]);

  const segments = useMemo(() => {
    const bySeg = new Map<number, GeoPoint[]>();
    for (const p of run.points) bySeg.set(p.seg, [...(bySeg.get(p.seg) ?? []), p]);
    return [...bySeg.values()];
  }, [run.points]);
  const lastPoint = run.points[run.points.length - 1] ?? null;
  const secs = activeSeconds(run);
  const unitM = metersPerUnit(unit);

  const togglePause = () => {
    haptic.tap();
    if (run.status === 'running') run.pause();
    else run.resume();
    void maybeRefreshNotification(true);
  };

  const finish = async (saveIt: boolean) => {
    setStopSheet(false);
    const s = useRunStore.getState();
    await stopTracking().catch(() => {});
    if (saveIt) {
      if (s.points.length < 2 || !s.startedAt) {
        toast.error(t('Not enough GPS data to save this activity'));
      } else {
        const id = saveRun({ activity: s.activity, startedAt: s.startedAt, endedAt: Date.now(), activeSeconds: activeSeconds(s), points: s.points });
        s.reset();
        await flushRunState();
        router.replace({ pathname: '/run/[id]', params: { id, fresh: '1' } });
        return;
      }
    }
    s.reset();
    await flushRunState();
    router.back();
  };

  if (countdown !== null) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text color="textSecondary" size="lg">
          {run.activity === 'walk' ? t('Walk starts in') : t('Run starts in')}
        </Text>
        <Text weight="bold" color="workouts" maxFontSizeMultiplier={1} style={{ fontSize: font.display * 3, lineHeight: font.display * 3.4 }}>
          {countdown}
        </Text>
        <Button title={t('Cancel')} variant="ghost" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <RouteMap segments={segments} follow={lastPoint} style={{ flex: 1, borderRadius: 0 }} />
      <View style={{ backgroundColor: c.surface, paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.lg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, marginTop: -radius.lg }}>
        <View style={{ alignItems: 'center' }}>
          <Text size="display" weight="bold" color={run.status === 'paused' ? 'warning' : 'text'}>
            {formatDuration(secs)}
          </Text>
          {run.status === 'paused' ? (
            <Text color="warning" weight="semibold">
              {t('Paused')}
            </Text>
          ) : null}
        </View>
        <Row>
          <StatTile label={t('Distance')} value={distanceToDisplay(run.distance, unit).toFixed(2)} unit={unit} />
          <StatTile label={t('Pace')} value={formatPace(run.status === 'running' ? currentPace(run.points, 30, unitM) : null)} unit={`/${unit}`} />
          <StatTile label={t('Avg pace')} value={formatPace(pace(secs, run.distance, unitM))} unit={`/${unit}`} />
        </Row>
        <Row gap={spacing.md}>
          <Button
            title={run.status === 'running' ? t('Pause') : t('Resume')}
            icon={run.status === 'running' ? 'pause' : 'play'}
            large
            variant={run.status === 'running' ? 'secondary' : 'primary'}
            style={{ flex: 1 }}
            onPress={togglePause}
          />
          <Button title={t('Stop')} icon="stop" large variant="danger" style={{ flex: 1 }} onPress={() => setStopSheet(true)} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text size="sm" color="textSecondary">
            {t('Keep screen on')}
          </Text>
          <Switch value={keepAwake} onValueChange={(v) => setSettings({ keepAwakeOnRun: v })} trackColor={{ true: c.accent, false: c.surfaceRaised }} thumbColor={c.white} />
        </Row>
        <Text size="xs" color="textSecondary" align="center">
          {t('{n} GPS points · {m} filtered', { n: run.points.length, m: run.rejected })}
        </Text>
      </View>
      <Sheet visible={stopSheet} onClose={() => setStopSheet(false)} title={run.activity === 'walk' ? t('Finish walk?') : t('Finish run?')}>
        <ListItem icon="check-circle" title={t('Finish & save')} onPress={() => void finish(true)} />
        <ListItem
          icon="trash"
          danger
          title={t('Discard')}
          onPress={async () => {
            if (await confirm(t('Discard this activity?'), t('The recorded route will be lost.'), t('Discard'))) void finish(false);
          }}
        />
        <ListItem icon="x" title={t('Keep going')} onPress={() => setStopSheet(false)} chevron={false} />
      </Sheet>
    </View>
  );
}
