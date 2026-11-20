import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, EmptyState, IconButton, SkeletonList, Text } from '@/components';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { useWorkouts } from '@/features/workouts/api/queries';
import { formatDateTime, formatDurationShort, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { spacing, useTheme } from '@/theme';

export default function WorkoutHistory() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const q = useWorkouts();
  const unit = useSettings((s) => s.units.weight);
  const [pick, setPick] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: 'History', headerRight: () => <IconButton icon="calendar-outline" onPress={() => setPick(true)} label="Pick a date" /> }} />
      <DayPickerSheet visible={pick} value={today()} maxDay={today()} title="Jump to a day" onClose={() => setPick(false)} onSelect={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })} />
      {q.isLoading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonList />
        </View>
      ) : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(w) => w.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.lg + insets.bottom, gap: spacing.md }}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.accent} colors={[c.accent]} />}
          ListEmptyComponent={<EmptyState icon="time-outline" title="No workouts yet" message="Finished workouts show up here." />}
          renderItem={({ item: w }) => (
            <Card onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })} style={{ gap: 2 }}>
              <Text weight="bold">{w.name}</Text>
              <Text size="sm" color="textSecondary">
                {formatDateTime(w.started_at)}
              </Text>
              <Text size="sm" color="textSecondary">
                {formatDurationShort(w.duration_seconds)} · {w.total_sets} sets · {formatWeight(Number(w.total_volume_kg), unit, 0)}
                {w.pr_count ? ` · 🏆 ${w.pr_count} PR` : ''}
              </Text>
            </Card>
          )}
        />
      )}
    </View>
  );
}
