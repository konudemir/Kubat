import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, Label, Screen, SkeletonList, Text } from '@/components';
import { deleteTemplate, duplicateTemplate, setTemplateArchived, templateRowToDraft } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { latestIso, templateSummary } from '@/features/workouts/logic/templateSummary';
import { startWorkout } from '@/features/workouts/start';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { icon, spacing, useTheme } from '@/theme';

/**
 * A saved workout (template): name, summary, every exercise with its sets,
 * reps and weights (tap → exercise page), and a sticky "Start Workout".
 */
export default function RoutinePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const unit = useSettings((s) => s.units.weight);
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const templates = useTemplates();
  const rowsQ = useTemplateExercises();
  const workouts = useWorkouts();
  const tpl = templates.data?.find((t) => t.id === id);
  const rows = (rowsQ.data ?? []).filter((r) => r.template_id === id);

  if (templates.isLoading || rowsQ.isLoading) {
    return (
      <Screen>
        <SkeletonList />
      </Screen>
    );
  }
  if (!tpl) {
    return (
      <Screen>
        <EmptyState icon="alert" title="Workout not found" message="It may have been deleted on another device." />
      </Screen>
    );
  }

  const lastDone = latestIso(tpl.last_used_at, (workouts.data ?? []).find((w) => w.template_id === tpl.id)?.started_at);
  const w = (kg: number | null) => (kg === null ? '—' : `${trimNumber(weightToDisplay(kg, unit), 1)} ${unit}`);
  const edit = () => router.push({ pathname: '/workout/template/[id]', params: { id: tpl.id } });

  return (
    <>
      <Stack.Screen options={{ title: tpl.name, headerRight: () => <IconButton icon="pencil" onPress={edit} label="Edit workout" /> }} />
      <Screen
        onRefresh={() => (templates.refetch(), rowsQ.refetch())}
        refreshing={rowsQ.isRefetching}
        footer={
          <View style={{ padding: spacing.lg, backgroundColor: c.bg }}>
            <Button title="Start Workout" icon="play" large onPress={() => void startWorkout(tpl, rowsQ.data ?? [])} />
          </View>
        }>
        <View style={{ gap: spacing.xs }}>
          <Text size="xl" weight="bold">
            {tpl.name}
          </Text>
          <Text size="sm" color="textSecondary">
            {templateSummary(rows, defaultRest, lastDone)}
          </Text>
          {tpl.archived_at ? (
            <Text size="sm" color="warning">
              Archived
            </Text>
          ) : null}
          {tpl.notes ? <Text color="textSecondary">{tpl.notes}</Text> : null}
        </View>

        {rows.length === 0 ? (
          <Card>
            <EmptyState compact icon="dumbbell" title="No exercises yet" message="Add exercises to this workout." action="Edit workout" onAction={edit} />
          </Card>
        ) : (
          rows.map((r) => {
            const d = templateRowToDraft(r);
            return (
              <Card key={r.id} onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: r.exercise_id } })} style={{ gap: spacing.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <ExerciseAnimation exerciseId={r.exercise_id} size={56} still />
                  <View style={{ flex: 1 }}>
                    <Text weight="semibold" numberOfLines={2}>
                      {r.exercise_name}
                    </Text>
                    <Text size="xs" color="textSecondary">
                      {d.sets.length} set{d.sets.length === 1 ? '' : 's'} · rest {formatDuration(r.rest_seconds ?? defaultRest)}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={icon.sm} tone="textMuted" />
                </View>
                <View style={{ gap: spacing.xs }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Label style={{ width: spacing.xxl + spacing.sm }}>Set</Label>
                    <Label style={{ flex: 1 }}>Weight</Label>
                    <Label style={{ flex: 1 }}>Reps</Label>
                  </View>
                  {d.sets.map((s, i) => (
                    <View key={i} style={{ flexDirection: 'row' }}>
                      <Text size="sm" color="textSecondary" style={{ width: spacing.xxl + spacing.sm }}>
                        {i + 1}
                      </Text>
                      <Text size="sm" style={{ flex: 1 }}>
                        {w(s.weight_kg)}
                      </Text>
                      <Text size="sm" style={{ flex: 1 }}>
                        {s.reps ?? '—'}
                      </Text>
                    </View>
                  ))}
                </View>
                {r.notes ? (
                  <Text size="xs" color="textSecondary">
                    {r.notes}
                  </Text>
                ) : null}
              </Card>
            );
          })
        )}

        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <Button
            title="Duplicate"
            icon="copy"
            variant="ghost"
            small
            onPress={() => {
              duplicateTemplate(tpl, rowsQ.data ?? [], templates.data?.length ?? 0);
              toast.success(`Copied ${tpl.name}`);
            }}
          />
          <Button
            title={tpl.archived_at ? 'Restore' : 'Archive'}
            icon={tpl.archived_at ? 'archive-restore' : 'archive'}
            variant="ghost"
            small
            onPress={() => {
              setTemplateArchived(tpl, !tpl.archived_at);
              toast.success(tpl.archived_at ? `Restored ${tpl.name}` : `Archived ${tpl.name}`);
            }}
          />
          <Button
            title="Delete"
            icon="trash"
            variant="ghost"
            small
            onPress={async () => {
              if (await confirm('Delete workout?', `"${tpl.name}" will be removed. Past sessions stay in History.`, 'Delete')) {
                deleteTemplate(tpl, rowsQ.data ?? []);
                router.back();
              }
            }}
          />
        </View>
      </Screen>
    </>
  );
}
