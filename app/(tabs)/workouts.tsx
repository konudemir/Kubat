import { router } from 'expo-router';

import { Button, Card, EmptyState, Label, ListItem, Row, Screen, SkeletonList, Spacer, Text } from '@/components';
import { templateToActive } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { TemplateCard } from '@/features/workouts/components/TemplateCard';
import { ElapsedTimer } from '@/features/workouts/components/Timers';
import { ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { confirm } from '@/lib/confirm';
import type { TemplateRow } from '@/lib/db-types';
import { formatDateTime, formatDurationShort } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { spacing } from '@/theme';

export default function WorkoutsHome() {
  const active = useActiveWorkout((s) => s.workout);
  const start = useActiveWorkout((s) => s.start);
  const unit = useSettings((s) => s.units.weight);
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const workouts = useWorkouts();

  const begin = async (tpl?: TemplateRow) => {
    if (active && !(await confirm('Replace current workout?', `"${active.name}" is still in progress.`, 'Replace'))) return;
    void ensureNotificationPermission();
    start(tpl ? { name: tpl.name, templateId: tpl.id, exercises: templateToActive((rows.data ?? []).filter((r) => r.template_id === tpl.id)) } : undefined);
    router.push('/workout/active');
  };

  const refresh = () => {
    void templates.refetch();
    void rows.refetch();
    void workouts.refetch();
  };

  return (
    <Screen onRefresh={refresh} refreshing={templates.isRefetching}>
      {active ? (
        <Card raised onPress={() => router.push('/workout/active')} style={{ gap: spacing.xs }}>
          <Row>
            <Text weight="bold" color="accent">
              ● In progress
            </Text>
            <Spacer />
            <ElapsedTimer since={active.startedAt} />
          </Row>
          <Text size="lg" weight="bold">
            {active.name}
          </Text>
          <Text size="sm" color="textSecondary">
            Tap to resume
          </Text>
        </Card>
      ) : null}
      <Button title="Start empty workout" icon="add" large onPress={() => begin()} />

      <Row>
        <Label>Templates</Label>
        <Spacer />
        <Button title="New" icon="add" variant="ghost" small onPress={() => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } })} />
      </Row>
      {templates.isLoading ? (
        <SkeletonList rows={2} />
      ) : !templates.data?.length ? (
        <EmptyState icon="list-outline" title="No templates yet" message="Create a routine like “Push day” to start it in one tap." />
      ) : (
        templates.data.map((t) => <TemplateCard key={t.id} template={t} rows={rows.data ?? []} onStart={() => begin(t)} nextPosition={templates.data?.length ?? 0} />)
      )}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <ListItem icon="time-outline" title="History" subtitle={workouts.data?.length ? `${workouts.data.length} workouts` : undefined} onPress={() => router.push('/workout/history')} />
        <ListItem icon="barbell-outline" title="Exercises" subtitle="Library, history & progress" onPress={() => router.push('/exercises')} />
      </Card>

      {workouts.data?.length ? (
        <>
          <Label>Recent</Label>
          {workouts.data.slice(0, 3).map((w) => (
            <Card key={w.id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })} style={{ gap: 2 }}>
              <Text weight="bold">{w.name}</Text>
              <Text size="sm" color="textSecondary">
                {formatDateTime(w.started_at)} · {formatDurationShort(w.duration_seconds)} · {formatWeight(Number(w.total_volume_kg), unit, 0)}
                {w.pr_count ? ` · 🏆 ${w.pr_count}` : ''}
              </Text>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
