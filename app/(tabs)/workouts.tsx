import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Label, ListItem, Row, SkeletonList, Spacer, TabScreen, Text } from '@/components';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { TemplateCard } from '@/features/workouts/components/TemplateCard';
import { ElapsedTimer } from '@/features/workouts/components/Timers';
import { startWorkout } from '@/features/workouts/start';
import { useActiveWorkout } from '@/features/workouts/state/active';
import type { TemplateRow } from '@/lib/db-types';
import { formatDateTime, formatDurationShort } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';

export default function WorkoutsHome() {
  const { c } = useTheme();
  const active = useActiveWorkout((s) => s.workout);
  const unit = useSettings((s) => s.units.weight);
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const workouts = useWorkouts();

  const begin = (tpl?: TemplateRow) => void startWorkout(tpl, rows.data ?? []);

  const refresh = () => {
    void templates.refetch();
    void rows.refetch();
    void workouts.refetch();
  };

  return (
    <TabScreen
      title="Workouts"
      onRefresh={refresh}
      refreshing={templates.isRefetching}
      right={<IconButton icon="time-outline" soft onPress={() => router.push('/workout/history')} label="History" />}>
      {active ? (
        <Card tone="accent" enterIndex={0} onPress={() => router.push('/workout/active')} style={{ gap: spacing.xs }}>
          <Row>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
            <Text weight="bold" color="accent" size="sm">
              In progress
            </Text>
            <Spacer />
            {active.durationOverride ? <Text size="xs" weight="bold" color="accent">Past workout</Text> : <ElapsedTimer since={active.startedAt} />}
          </Row>
          <Text size="xl" weight="heavy" numberOfLines={1}>
            {active.name}
          </Text>
          <Text size="sm" color="textSecondary">
            Tap to resume
          </Text>
        </Card>
      ) : (
        <Button title="Start empty workout" icon="add" large onPress={() => begin()} />
      )}

      <Row>
        <Label>Templates</Label>
        <Spacer />
        <Button title="New" icon="add" variant="ghost" small onPress={() => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } })} />
      </Row>
      {templates.isLoading ? (
        <SkeletonList rows={2} />
      ) : !templates.data?.length ? (
        <Card>
          <EmptyState
            compact
            icon="list-outline"
            title="No templates yet"
            message="Create a routine like “Push day” to start it in one tap."
            action="Create template"
            onAction={() => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } })}
          />
        </Card>
      ) : (
        templates.data.map((t, i) => <TemplateCard key={t.id} template={t} rows={rows.data ?? []} onStart={() => begin(t)} nextPosition={templates.data?.length ?? 0} enterIndex={i + 1} />)
      )}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <ListItem icon="time-outline" title="History" subtitle={workouts.data?.length ? `${workouts.data.length} workouts` : 'No workouts yet'} onPress={() => router.push('/workout/history')} />
        <ListItem icon="barbell-outline" tint="fat" title="Exercises" subtitle="Library, history & progress" onPress={() => router.push('/exercises')} />
      </Card>

      {workouts.data?.length ? (
        <>
          <Label>Recent</Label>
          {workouts.data.slice(0, 3).map((w) => (
            <Card key={w.id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })}>
              <Row gap={spacing.md}>
                <View style={{ width: 40, height: 40, borderRadius: radius.lg, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={w.pr_count ? 'trophy-outline' : 'barbell-outline'} size={20} color={w.pr_count ? c.warning : c.accent} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight="bold" numberOfLines={1}>
                    {w.name}
                  </Text>
                  <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {formatDateTime(w.started_at)} · {formatDurationShort(w.duration_seconds)} · {formatWeight(Number(w.total_volume_kg), unit, 0)}
                    {w.pr_count ? ` · ${w.pr_count} PR` : ''}
                  </Text>
                </View>
              </Row>
            </Card>
          ))}
        </>
      ) : null}
    </TabScreen>
  );
}
