import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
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
import { font, spacing, useTheme } from '@/theme';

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
    if (run.status !== 'idle') void ensureTrackingIfActive().catch((e) => toast.error(`GPS: ${String(e)}`));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 3-2-1 countdown, then start recording.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      useRunStore.getState().begin(useRunStore.getState().activity);
      startTracking().catch((e) => {
        toast.error(`Couldn't start GPS: ${e instanceof Error ? e.message : String(e)}`);
        useRunStore.getState().reset();
        router.back();
      });
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const t = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(t);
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
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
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
        toast.error('Not enough GPS data to save this activity');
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
          {run.activity === 'walk' ? 'Walk' : 'Run'} starts in
        </Text>
        <Text weight="heavy" color="accent" style={{ fontSize: 140, lineHeight: 160 }}>
          {countdown}
        </Text>
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <RouteMap segments={segments} follow={lastPoint} style={{ flex: 1, borderRadius: 0 }} />
      <View style={{ backgroundColor: c.surface, paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.lg, borderTopWidth: 1, borderTopColor: c.border }}>
        <View style={{ alignItems: 'center' }}>
          <Text weight="heavy" tabular style={{ fontSize: 56, lineHeight: 62 }} color={run.status === 'paused' ? 'warning' : 'text'}>
            {formatDuration(secs)}
          </Text>
          {run.status === 'paused' ? (
            <Text color="warning" weight="bold">
              PAUSED
            </Text>
          ) : null}
        </View>
        <Row>
          <StatTile label="Distance" value={distanceToDisplay(run.distance, unit).toFixed(2)} unit={unit} />
          <StatTile label="Pace" value={formatPace(run.status === 'running' ? currentPace(run.points, 30, unitM) : null)} unit={`/${unit}`} />
          <StatTile label="Avg pace" value={formatPace(pace(secs, run.distance, unitM))} unit={`/${unit}`} />
        </Row>
        <Row gap={spacing.md}>
          <Button
            title={run.status === 'running' ? 'Pause' : 'Resume'}
            icon={run.status === 'running' ? 'pause' : 'play'}
            large
            variant={run.status === 'running' ? 'secondary' : 'primary'}
            style={{ flex: 1, height: 64 }}
            onPress={togglePause}
          />
          <Button title="Stop" icon="stop" large variant="danger" style={{ flex: 1, height: 64 }} onPress={() => setStopSheet(true)} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text size="sm" color="textSecondary">
            Keep screen on
          </Text>
          <Switch value={keepAwake} onValueChange={(v) => setSettings({ keepAwakeOnRun: v })} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.white} />
        </Row>
        <Text size="xs" color="textMuted" align="center" style={{ fontSize: font.xs }}>
          {run.points.length} GPS points · {run.rejected} filtered
        </Text>
      </View>
      <Sheet visible={stopSheet} onClose={() => setStopSheet(false)} title={`Finish ${run.activity}?`}>
        <ListItem icon="checkmark-circle" title="Finish & save" onPress={() => void finish(true)} />
        <ListItem
          icon="trash-outline"
          danger
          title="Discard"
          onPress={async () => {
            if (await confirm('Discard this activity?', 'The recorded route will be lost.', 'Discard')) void finish(false);
          }}
        />
        <ListItem icon="close" title="Keep going" onPress={() => setStopSheet(false)} chevron={false} />
      </Sheet>
    </View>
  );
}
