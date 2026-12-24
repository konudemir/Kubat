/** Fasts (offline queue via src/lib/db.ts) + the "fast goal reached" notification. */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { fetchAll, remove, save, useRows } from '@/lib/db';
import type { FastRow } from '@/lib/db-types';
import { t } from '@/lib/i18n';
import { newId } from '@/lib/id';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { fastStatus } from './logic';
import { cmp } from '@/lib/order';

const NOTIF_ID = 'kubat-fast-goal';
const CHANNEL = 'reminders';

export function useFasts() {
  return useRows({
    table: 'fasts',
    key: ['all'],
    fetch: () => fetchAll<FastRow>((f, tv) => supabase.from('fasts').select('*').order('started_at', { ascending: false }).range(f, tv)),
    match: () => true,
    sort: (a, b) => cmp(b.started_at, a.started_at),
  });
}

export function startFast(targetHours: number, startedAt = new Date()) {
  const uid = currentUserId();
  if (!uid) return;
  const now = new Date().toISOString();
  const row: FastRow = { id: newId(), user_id: uid, started_at: startedAt.toISOString(), ended_at: null, target_hours: targetHours, created_at: now, updated_at: now };
  save('fasts', row);
  void scheduleFastGoal(row);
}

export function updateFast(fast: FastRow, patch: Partial<Pick<FastRow, 'started_at' | 'ended_at' | 'target_hours'>>) {
  const next = { ...fast, ...patch };
  save('fasts', next);
  if (next.ended_at) void cancelFastGoal();
  else void scheduleFastGoal(next);
}

export function endFast(fast: FastRow) {
  updateFast(fast, { ended_at: new Date().toISOString() });
}

export function deleteFast(fast: FastRow) {
  remove('fasts', fast.id);
  if (!fast.ended_at) void cancelFastGoal();
}

/** One local notification when the target is reached (replaces any earlier one). */
export async function scheduleFastGoal(fast: FastRow) {
  await cancelFastGoal();
  const at = fastStatus(fast, Date.now()).goalAt;
  if (at <= Date.now() + 1000) return;
  try {
    if (!(await ensureNotificationPermission())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: t('Reminders'), importance: Notifications.AndroidImportance.DEFAULT }).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIF_ID,
      content: { title: t('Fasting goal reached'), body: t('You fasted {n} hours. End your fast in Kubat when you eat.', { n: Number(fast.target_hours) }) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
    });
  } catch {
    // notifications unavailable (web / tests)
  }
}

export async function cancelFastGoal() {
  try {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID);
  } catch {
    // unavailable
  }
}
