import { router } from 'expo-router';

import { confirm } from '@/lib/confirm';
import type { TemplateExerciseRow, TemplateRow } from '@/lib/db-types';
import { templateToActive } from './api/mutations';
import { ensureNotificationPermission } from './logic/restNotifications';
import { useActiveWorkout } from './state/active';

/**
 * Start a workout (empty or from a template) and open it. Asks before
 * replacing an in-progress workout. Shared by Workouts tab, Today and quick-add.
 */
export async function startWorkout(tpl?: TemplateRow, rows: TemplateExerciseRow[] = []): Promise<void> {
  const active = useActiveWorkout.getState().workout;
  if (active && !(await confirm('Replace current workout?', `"${active.name}" is still in progress.`, 'Replace'))) return;
  void ensureNotificationPermission();
  useActiveWorkout
    .getState()
    .start(tpl ? { name: tpl.name, templateId: tpl.id, exercises: templateToActive(rows.filter((r) => r.template_id === tpl.id)) } : undefined);
  router.push('/workout/active');
}

/** Resume the in-progress workout, or start an empty one. */
export function resumeOrStartWorkout() {
  if (useActiveWorkout.getState().workout) router.push('/workout/active');
  else void startWorkout();
}
