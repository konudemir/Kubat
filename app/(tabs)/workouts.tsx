import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, IconButton, Label, ListItem, Num, ProgressBar, Rows, SectionHeader, Skeleton, TabScreen, Text } from '@/components';
import { weekProgress } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { dayOfIso } from '@/features/today/logic/today';
import { deleteTemplate, setTemplateArchived } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { TemplateCard } from '@/features/workouts/components/TemplateCard';
import { latestIso } from '@/features/workouts/logic/templateSummary';
import { startWorkout } from '@/features/workouts/start';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { useCoreWorkoutIds } from '@/features/workouts/useCoreWorkouts';
import { splitWorkoutCounts } from '@/features/burn/logic/strength';
import { confirm } from '@/lib/confirm';
import type { TemplateRow } from '@/lib/db-types';
import { formatDateTime, formatDurationShort, startOfWeek, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { formatWeight } from '@/lib/units';
import { control, icon, motion, spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

export default function WorkoutsHome() {
  const active = useActiveWorkout((s) => s.workout);
  const unit = useSettings((s) => s.units.weight);
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const workouts = useWorkouts();
  const [showArchived, setShowArchived] = useState(false);

  const goals = useGoals();
  const thisWeek = startOfWeek(today());
  const inWeek = (workouts.data ?? []).filter((w) => dayOfIso(w.started_at) >= thisWeek);
  const coreIds = useCoreWorkoutIds(thisWeek, today());
  const counts = goals.splitCore ? splitWorkoutCounts(inWeek, coreIds) : { gym: inWeek.length, core: 0 };
  const week = weekProgress(counts.gym, goals.workoutsPerWeek);
  const coreWeek = weekProgress(counts.core, goals.coreWorkoutsPerWeek);

  const all = templates.data ?? [];
  const current = all.filter((tv) => !tv.archived_at);
  const archived = all.filter((tv) => !!tv.archived_at);
  /** Last session per template (workouts are newest first). */
  const lastByTemplate = useMemo(() => {
    const m = new Map<string, string>();
    for (const w of workouts.data ?? []) if (w.template_id && !m.has(w.template_id)) m.set(w.template_id, w.started_at);
    return m;
  }, [workouts.data]);

  const begin = (tpl?: TemplateRow) => void startWorkout(tpl, rows.data ?? []);
  const newTemplate = () => router.push({ pathname: '/workout/template/[id]', params: { id: 'new' } });

  const refresh = () => {
    void templates.refetch();
    void rows.refetch();
    void workouts.refetch();
  };

  const card = (tv: TemplateRow, i: number) => (
    <TemplateCard
      key={tv.id}
      enterIndex={i}
      template={tv}
      rows={(rows.data ?? []).filter((r) => r.template_id === tv.id)}
      lastDone={latestIso(tv.last_used_at, lastByTemplate.get(tv.id))}
      defaultRestSeconds={defaultRest}
      onOpen={() => router.push({ pathname: '/workout/routine/[id]', params: { id: tv.id } })}
      onEdit={() => router.push({ pathname: '/workout/template/[id]', params: { id: tv.id } })}
      onArchive={() => {
        setTemplateArchived(tv, true);
        toast.success(t('Archived {name}', { name: tv.name }));
      }}
      onRestore={() => {
        setTemplateArchived(tv, false);
        toast.success(t('Restored {name}', { name: tv.name }));
      }}
      onDelete={async () => {
        if (await confirm(t('Delete workout?'), t('“{name}” will be removed. Past sessions stay in History.', { name: tv.name }), t('Delete'))) deleteTemplate(tv, rows.data ?? []);
      }}
    />
  );

  return (
    <TabScreen
      title={t('Workouts')}
      onRefresh={refresh}
      refreshing={templates.isRefetching}
      right={
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="history" onPress={() => router.push('/workout/history')} label={t('History')} />
          <IconButton icon="calendar" onPress={() => router.push('/workout/calendar')} label={t('Workout calendar')} />
        </View>
      }>
      <SectionHeader title={t('Your Workouts')} action={t('New')} onAction={newTemplate} />
      {templates.isLoading ? (
        <TemplateSkeleton />
      ) : !current.length ? (
        <Card>
          <EmptyState compact icon="list" title={t('No workouts yet')} message={t('Save a routine like Push day to start it in one tap.')} action={t('Create workout')} onAction={newTemplate} />
        </Card>
      ) : (
        current.map(card)
      )}
      {archived.length ? (
        <>
          <Pressable
            onPress={() => setShowArchived((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showArchived }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
            <Icon name={showArchived ? 'chevron-down' : 'chevron-right'} size={icon.sm} tone="textSecondary" />
            <Text size="sm" weight="semibold" color="textSecondary">
              {t('Archived ({n})', { n: archived.length })}
            </Text>
          </Pressable>
          {showArchived ? archived.map(card) : null}
        </>
      ) : null}

      {active ? null : <Button title={t('Start empty workout')} icon="plus" variant="secondary" large onPress={() => begin()} />}

      <Card tone="workouts" style={{ gap: spacing.sm }} onPress={() => router.push('/goals')}>
        <Label>{t('This week')}</Label>
        <Num value={String(week.count)} unit={goals.splitCore ? t('of {n} gym workouts', { n: week.goal }) : t('of {n} workouts', { n: week.goal })} size="xl" color={week.done ? 'success' : 'text'} />
        <ProgressBar value={week.count} max={week.goal} color="workouts" track="surface" height={spacing.sm} />
        {goals.splitCore ? (
          <>
            <Num value={String(coreWeek.count)} unit={t('of {n} core workouts', { n: coreWeek.goal })} size="lg" color={coreWeek.done ? 'success' : 'text'} />
            <ProgressBar value={coreWeek.count} max={coreWeek.goal} color="workouts" track="surface" height={spacing.sm} />
          </>
        ) : null}
      </Card>

      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>
          <ListItem icon="history" title={t('History')} value={workouts.data?.length ? `${workouts.data.length}` : undefined} onPress={() => router.push('/workout/history')} />
          <ListItem icon="dumbbell" title={t('Exercises')} onPress={() => router.push('/exercises')} />
        </Rows>
      </Card>

      {workouts.data?.length ? (
        <>
          <SectionHeader title={t('Recent')} />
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

/** Matches TemplateCard: name, summary line, exercise line, small buttons on the right. */
function TemplateSkeleton() {
  return (
    <>
      {[0, 1].map((i) => (
        <Card key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Skeleton line="md" width="40%" />
            <Skeleton line="sm" width="75%" />
            <Skeleton line="xs" width="60%" />
          </View>
          <Skeleton height={control.sm} width={control.sm * 3} />
        </Card>
      ))}
    </>
  );
}
