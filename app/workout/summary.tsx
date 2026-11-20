import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, Label, Row, Screen, Text } from '@/components';
import type { FinishSummary } from '@/features/workouts/api/mutations';
import { formatDurationShort } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';

/** Shown right after finishing a workout. */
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
      <Stack.Screen options={{ title: 'Workout complete', headerBackVisible: false }} />
      <Screen>
        <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
          <Text size="display">🏁</Text>
          <Text size="xxl" weight="heavy">
            Nice work!
          </Text>
        </View>
        {s ? (
          <>
            <Row gap={spacing.md}>
              <Stat label="Duration" value={formatDurationShort(s.durationSeconds)} />
              <Stat label="Volume" value={formatWeight(s.volumeKg, unit, 0)} />
              <Stat label="Sets" value={String(s.sets)} />
            </Row>
            <Card style={{ gap: spacing.sm }}>
              <Label>Personal records</Label>
              {s.prs.length ? (
                s.prs.map((p, i) => (
                  <Text key={i} weight="semibold">
                    🏆 {p.exercise}: {trimNumber(weightToDisplay(p.weightKg, unit), 1)} {unit} × {p.reps}
                  </Text>
                ))
              ) : (
                <Text color="textSecondary">No new PRs this time — keep pushing.</Text>
              )}
            </Card>
            <Button title="View workout" variant="secondary" onPress={() => router.replace({ pathname: '/workout/[id]', params: { id: s.workoutId } })} />
          </>
        ) : null}
        <Button title="Done" large onPress={() => router.dismissTo('/workouts')} />
      </Screen>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center' }}>
      <Label>{label}</Label>
      <Text size="lg" weight="bold">
        {value}
      </Text>
    </Card>
  );
}
