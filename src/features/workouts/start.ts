import { router } from 'expo-router';

import { confirm } from '@/lib/confirm';
import type { TemplateExerciseRow, TemplateRow } from '@/lib/db-types';
import { templateToActive } from './api/mutations';
import { ensureNotificationPermission } from './logic/restNotifications';
import { useActiveWorkout } from './state/active';
import { t } from '@/lib/i18n';

/**
 * Start a workout (empty or from a template) and open it. Asks before
 * replacing an in-progress workout. Shared by Workouts tab, Today and quick-add.
 */
export async function startWorkout(tpl?: TemplateRow, rows: TemplateExerciseRow[] = []): Promise<void> {
  const active = useActiveWorkout.getState().workout;
  if (active && !(await confirm(t('Replace current workout?'), t('“{name}” is still in progress.', { name: active.name }), t('Replace')))) return;
  void ensureNotificationPermission();
  useActiveWorkout
    .getState()
    .start(tpl ? { name: tpl.name, templateId: tpl.id, exercises: templateToActive(rows.filter((r) => r.template_id === tpl.id)) } : undefined);
  router.push('/workout/active');
}

/**
 * Log a workout that already happened (calendar → day): opens the normal
 * editor with a backdated start and a fixed duration; finishing saves it on that date.
 */
export async function logPastWorkout(startedAt: Date, durationMinutes: number, tpl?: TemplateRow, rows: TemplateExerciseRow[] = []): Promise<void> {
  const active = useActiveWorkout.getState().workout;
  if (active && !(await confirm(t('Replace current workout?'), t('“{name}” is still in progress.', { name: active.name }), t('Replace')))) return;
  useActiveWorkout.getState().start({
    name: tpl?.name ?? t('Workout'),
    templateId: tpl?.id ?? null,
    exercises: tpl ? templateToActive(rows.filter((r) => r.template_id === tpl.id)) : [],
    startedAt: startedAt.getTime(),
    durationOverride: Math.max(60, Math.round(durationMinutes * 60)),
  });
  router.push('/workout/active');
}

/** Resume the in-progress workout, or start an empty one. */
export function resumeOrStartWorkout() {
  if (useActiveWorkout.getState().workout) router.push('/workout/active');
  else void startWorkout();
}
