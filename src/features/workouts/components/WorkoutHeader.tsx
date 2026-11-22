import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton, Label, Num, Text } from '@/components';
import { formatDateTime, formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { groupNumber, weightToDisplay } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import { sessionStats } from '../logic/strength';
import type { ActiveWorkout } from '../types';
import { useTick } from './Timers';

/** Pinned live-workout header: minimize, Finish, and the three numbers that matter. */
export function WorkoutHeader({
  workout,
  onMinimize,
  onFinish,
  saving,
  finishLabel = 'Finish',
}: {
  workout: ActiveWorkout;
  onMinimize: () => void;
  onFinish: () => void;
  saving: boolean;
  finishLabel?: string;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useSettings((s) => s.units.weight);
  useTick();
  const stats = sessionStats(workout.exercises);
  const past = !!workout.durationOverride;
  // eslint-disable-next-line react-hooks/purity -- elapsed time reads the clock on every tick
  const elapsed = past ? (workout.durationOverride ?? 0) : (Date.now() - workout.startedAt) / 1000;
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingTop: spacing.xs, gap: spacing.sm }}>
        <IconButton icon="chevron-down" onPress={onMinimize} label="Minimize workout" />
        <Text weight="semibold" style={{ flex: 1 }} align="center" numberOfLines={1}>
          {workout.editing ? 'Editing workout' : past ? `Past · ${formatDateTime(new Date(workout.startedAt).toISOString())}` : 'Workout'}
        </Text>
        <Button title={finishLabel} small onPress={onFinish} loading={saving} style={{ minWidth: spacing.xxl * 3 }} />
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <Label>Time</Label>
          <Num value={formatDuration(elapsed)} size="lg" color={past ? 'textSecondary' : 'text'} />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Volume</Label>
          <Num value={groupNumber(weightToDisplay(stats.volumeKg, unit))} unit={unit} size="lg" />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Sets</Label>
          <Num value={String(stats.doneSets)} unit={`/ ${stats.totalSets}`} size="lg" />
        </View>
      </View>
    </View>
  );
}
