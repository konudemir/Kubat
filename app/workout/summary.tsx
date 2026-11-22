import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Divider, Icon, Label, Num, Screen, SectionHeader, Text } from '@/components';
import type { FinishSummary } from '@/features/workouts/api/mutations';
import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { icon, spacing } from '@/theme';

/** Shown right after finishing: time, volume, sets, PRs. */
export default function WorkoutSummary() {
  const { data } = useLocalSearchParams<{ data: string }>();
  const unit = useSettings((s) => s.units.weight);
  let s: FinishSummary | null = null;
  try {
    s = JSON.parse(data ?? '') as FinishSummary;
  } catch {
    s = null;
  }
  return (
    <>
      <Stack.Screen options={{ title: 'Workout complete', headerBackVisible: false, gestureEnabled: false }} />
      <Screen
        footer={
          <View style={{ padding: spacing.lg, gap: spacing.sm }}>
            <Button title="Done" large onPress={() => router.dismissTo('/workouts')} />
            {s ? <Button title="View workout" variant="ghost" onPress={() => router.replace({ pathname: '/workout/[id]', params: { id: s.workoutId } })} /> : null}
          </View>
        }>
        {s ? (
          <>
            <Card style={{ gap: spacing.lg }}>
              <View>
                <Label>Time</Label>
                <Num value={formatDuration(s.durationSeconds)} size="display" />
              </View>
              <Divider />
              <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                <View style={{ flex: 1 }}>
                  <Label>Volume</Label>
                  <Num value={groupNumber(weightToDisplay(s.volumeKg, unit))} unit={unit} size="lg" />
                </View>
                <View style={{ flex: 1 }}>
                  <Label>Sets</Label>
                  <Num value={String(s.sets)} size="lg" />
                </View>
                <View style={{ flex: 1 }}>
                  <Label>PRs</Label>
                  <Num value={String(s.prs.length)} size="lg" color={s.prs.length ? 'warning' : 'text'} />
                </View>
              </View>
            </Card>
            <SectionHeader title="Personal records" />
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              {s.prs.length ? (
                s.prs.map((p, i) => (
                  <View key={i}>
                    {i > 0 ? <Divider /> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
                      <Icon name="trophy" size={icon.md} tone="warning" />
                      <Text weight="medium" style={{ flex: 1 }} numberOfLines={2}>
                        {p.exercise}
                      </Text>
                      <Text weight="semibold">{p.label ?? (p.weightKg !== undefined ? `${trimNumber(weightToDisplay(p.weightKg, unit), 1)} ${unit} × ${p.reps}` : '')}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text color="textSecondary" style={{ paddingVertical: spacing.lg }}>
                  No new records this session.
                </Text>
              )}
            </Card>
          </>
        ) : (
          <Text color="textSecondary">Workout saved.</Text>
        )}
      </Screen>
    </>
  );
}
