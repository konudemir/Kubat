import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, EmptyState, IconButton, SkeletonList, Text } from '@/components';
import { usePullRefresh } from '@/components/usePullRefresh';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { useWorkouts } from '@/features/workouts/api/queries';
import { formatDateTime, formatDurationShort, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';

export default function WorkoutHistory() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const q = useWorkouts();
  const pull = usePullRefresh(() => void q.refetch(), q.isRefetching);
  const unit = useSettings((s) => s.units.weight);
  const [pick, setPick] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: t('History'), headerRight: () => <IconButton icon="calendar" onPress={() => setPick(true)} label={t('Pick a date')} /> }} />
      <DayPickerSheet visible={pick} value={today()} maxDay={today()} title={t('Jump to a day')} onClose={() => setPick(false)} onSelect={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })} />
      {q.isLoading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonList />
        </View>
      ) : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(w) => w.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.lg + insets.bottom, gap: spacing.md }}
          refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={c.accent} colors={[c.accent]} />}
          ListEmptyComponent={<EmptyState icon="clock" title={t('No workouts yet')} message={t('Finished workouts show up here.')} />}
          renderItem={({ item: w }) => (
            <Card onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })} >
              <Text weight="bold">{w.name}</Text>
              <Text size="sm" color="textSecondary">
                {formatDateTime(w.started_at)}
              </Text>
              <Text size="sm" color="textSecondary">
                {formatDurationShort(w.duration_seconds)} · {tp(w.total_sets, '{n} set', '{n} sets')} · {formatWeight(Number(w.total_volume_kg), unit, 0)}
                {w.pr_count ? ` · ${tp(w.pr_count, '{n} PR', '{n} PRs')}` : ''}
              </Text>
            </Card>
          )}
        />
      )}
    </View>
  );
}
