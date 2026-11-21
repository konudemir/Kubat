import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, Label, ListItem, Num, ProgressBar, Rows, SectionHeader, Skeleton, TabScreen } from '@/components';
import { weekProgress } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { dayOfIso } from '@/features/today/logic/today';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { TemplateCard } from '@/features/workouts/components/TemplateCard';
import { startWorkout } from '@/features/workouts/start';
import { useActiveWorkout } from '@/features/workouts/state/active';
import type { TemplateRow } from '@/lib/db-types';
import { formatDateTime, formatDurationShort, startOfWeek, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight } from '@/lib/units';
import { control, icon, spacing } from '@/theme';

export default function WorkoutsHome() {
  const active = useActiveWorkout((s) => s.workout);
  const unit = useSettings((s) => s.units.weight);
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const workouts = useWorkouts();

  const goals = useGoals();
  const thisWeek = startOfWeek(today());
  const week = weekProgress((workouts.data ?? []).filter((w) => dayOfIso(w.started_at) >= thisWeek).length, goals.workoutsPerWeek);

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
      right={<IconButton icon="history" onPress={() => router.push('/workout/history')} label="History" />}>
      <Card tone="workouts" style={{ gap: spacing.sm }} onPress={() => router.push('/goals')}>
        <Label>This week</Label>
        <Num value={String(week.count)} unit={`of ${week.goal} workouts`} size="xl" color={week.done ? 'success' : 'text'} />
        <ProgressBar value={week.count} max={week.goal} color="workouts" track="surface" height={spacing.sm} />
      </Card>
      {active ? null : <Button title="Start empty workout" icon="plus" large onPress={() => begin()} />}

      <SectionHeader title="Templates" action="New" onAction={() => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } })} />
      {templates.isLoading ? (
        <TemplateSkeleton />
      ) : !templates.data?.length ? (
        <Card>
          <EmptyState
            compact
            icon="list"
            title="No templates yet"
            message="Save a routine like Push day to start it in one tap."
            action="Create template"
            onAction={() => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } })}
          />
        </Card>
      ) : (
        templates.data.map((t) => <TemplateCard key={t.id} template={t} rows={rows.data ?? []} onStart={() => begin(t)} nextPosition={templates.data?.length ?? 0} />)
      )}

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>
          <ListItem icon="history" title="History" value={workouts.data?.length ? `${workouts.data.length}` : undefined} onPress={() => router.push('/workout/history')} />
          <ListItem icon="dumbbell" title="Exercises" onPress={() => router.push('/exercises')} />
        </Rows>
      </Card>

      {workouts.data?.length ? (
        <>
          <SectionHeader title="Recent" />
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            <Rows>
              {workouts.data.slice(0, 3).map((w) => (
                <ListItem
                  key={w.id}
                  title={w.name}
                  subtitle={`${formatDateTime(w.started_at)} · ${formatDurationShort(w.duration_seconds)} · ${formatWeight(Number(w.total_volume_kg), unit, 0)}`}
                  right={w.pr_count ? <Icon name="trophy" size={icon.sm} tone="warning" /> : undefined}
                  onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })}
                />
              ))}
            </Rows>
          </Card>
        </>
      ) : null}
    </TabScreen>
  );
}

/** Matches TemplateCard: name, one line of exercises, a Start button. */
function TemplateSkeleton() {
  return (
    <>
      {[0, 1].map((i) => (
        <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Skeleton line="md" width="40%" />
            <Skeleton line="sm" width="85%" />
          </View>
          <Skeleton height={control.sm} width={spacing.xxl * 2} />
        </Card>
      ))}
    </>
  );
}
