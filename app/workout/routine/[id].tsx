import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, Screen, SkeletonList, Text } from '@/components';
import { deleteTemplate, duplicateTemplate, setTemplateArchived, templateRowToDraft } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { ExerciseAnimation } from '@/features/workouts/components/ExerciseAnimation';
import { latestIso, templateSummary } from '@/features/workouts/logic/templateSummary';
import { exerciseDisplayName, useExerciseLibrary } from '@/features/workouts/exercises';
import { supersetAt } from '@/features/workouts/logic/superset';
import { setLabel, setTypeTag } from '@/features/workouts/logic/tracking';
import { useUnitOf } from '@/features/workouts/useExerciseUnit';
import { startWorkout } from '@/features/workouts/start';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { icon, spacing, useTheme } from '@/theme';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';

/**
 * A saved workout (template): name, summary, every exercise with its sets,
 * reps and weights (tap → exercise page), and a sticky "Start Workout".
 */
export default function RoutinePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const units = useSettings((s) => s.units);
  const unitOf = useUnitOf();
  const { byId } = useExerciseLibrary();
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const templates = useTemplates();
  const rowsQ = useTemplateExercises();
  const workouts = useWorkouts();
  const tpl = templates.data?.find((tv) => tv.id === id);
  const rows = (rowsQ.data ?? []).filter((r) => r.template_id === id);
  const rowsGroups = rows.map((r) => ({ supersetId: r.superset_group }));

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
        <EmptyState icon="alert" title={t('Workout not found')} message={t('It may have been deleted on another device.')} />
      </Screen>
    );
  }

  const lastDone = latestIso(tpl.last_used_at, (workouts.data ?? []).find((w) => w.template_id === tpl.id)?.started_at);
  const edit = () => router.push({ pathname: '/workout/template/[id]', params: { id: tpl.id } });

  return (
    <>
      <Stack.Screen options={{ title: tpl.name, headerRight: () => <IconButton icon="pencil" onPress={edit} label={t('Edit workout')} /> }} />
      <Screen
        onRefresh={() => (templates.refetch(), rowsQ.refetch())}
        refreshing={rowsQ.isRefetching}
        footer={
          <View style={{ padding: spacing.lg, backgroundColor: c.bg }}>
            <Button title={t('Start Workout')} icon="play" large onPress={() => void startWorkout(tpl, rowsQ.data ?? [])} />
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
              {t('Archived')}
            </Text>
          ) : null}
          {tpl.notes ? <Text color="textSecondary">{tpl.notes}</Text> : null}
        </View>

        {rows.length === 0 ? (
          <Card>
            <EmptyState compact icon="dumbbell" title={t('No exercises yet')} message={t('Add exercises to this workout.')} action={t('Edit workout')} onAction={edit} />
          </Card>
        ) : (
          rows.map((r, idx) => {
            const d = templateRowToDraft(r);
            return (
              <Card key={r.id} onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: r.exercise_id } })} style={{ gap: spacing.md }}>
                {supersetAt(rowsGroups, idx) ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.workouts }} /> : null}
                {supersetAt(rowsGroups, idx) ? (
                  <Text size="xs" weight="semibold" color="workouts">
                    {t('Superset {letter}', { letter: supersetAt(rowsGroups, idx)?.label ?? '' })}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <ExerciseAnimation exerciseId={r.exercise_id} size={56} still />
                  <View style={{ flex: 1 }}>
                    <Text weight="semibold" numberOfLines={2}>
                      {exerciseDisplayName(r.exercise_id, r.exercise_name)}
                    </Text>
                    <Text size="xs" color="textSecondary">
                      {tp(d.sets.length, '{n} set', '{n} sets')} · {t('rest {time}', { time: formatDuration(r.rest_seconds ?? defaultRest) })}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={icon.sm} tone="textMuted" />
                </View>
                <View style={{ gap: spacing.xs }}>
                  {(() => {
                    const tracking = byId.get(r.exercise_id)?.tracking ?? 'weight_reps';
                    let n = 0;
                    return d.sets.map((s, i) => {
                      const type = s.type ?? 'normal';
                      if (type !== 'warmup') n++;
                      const tag = setTypeTag(type) || String(n);
                      const label =
                        tracking === 'weight_reps' && s.weight_kg === null
                          ? `${s.reps ?? '—'} ${t('reps')}`
                          : setLabel(tracking, { weight_kg: s.weight_kg, reps: s.reps, duration_seconds: s.duration_seconds ?? null, distance_m: s.distance_m ?? null }, unitOf(r.exercise_id), units.distance);
                      return (
                        <View key={i} style={{ flexDirection: 'row' }}>
                          <Text size="sm" color={type === 'normal' ? 'textSecondary' : type === 'warmup' ? 'warning' : 'danger'} style={{ width: spacing.xxl + spacing.sm }}>
                            {tag}
                          </Text>
                          <Text size="sm" style={{ flex: 1 }}>
                            {label}
                          </Text>
                        </View>
                      );
                    });
                  })()}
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
            title={t('Duplicate')}
            icon="copy"
            variant="ghost"
            small
            onPress={() => {
              duplicateTemplate(tpl, rowsQ.data ?? [], templates.data?.length ?? 0);
              toast.success(t('Copied {name}', { name: tpl.name }));
            }}
          />
          <Button
            title={tpl.archived_at ? t('Restore') : t('Archive')}
            icon={tpl.archived_at ? 'archive-restore' : 'archive'}
            variant="ghost"
            small
            onPress={() => {
              setTemplateArchived(tpl, !tpl.archived_at);
              toast.success(tpl.archived_at ? t('Restored {name}', { name: tpl.name }) : t('Archived {name}', { name: tpl.name }));
            }}
          />
          <Button
            title={t('Delete')}
            icon="trash"
            variant="ghost"
            small
            onPress={async () => {
              if (await confirm(t('Delete workout?'), t('“{name}” will be removed. Past sessions stay in History.', { name: tpl.name }), t('Delete'))) {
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
