/**
 * Schedules the planned reminders as one-off local notifications
 * (expo-notifications, already in the app for the rest timer: no new
 * permission or native code). Safe to call often; it only changes the diff.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { diffSchedule, ID_PREFIX, LEGACY_IDS, type PlannedReminder } from './logic';
import { t } from '@/lib/i18n';

const CHANNEL = 'reminders';
let running: Promise<void> | null = null;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: t('Reminders'), importance: Notifications.AndroidImportance.DEFAULT }).catch(() => {});
}

async function apply(planned: PlannedReminder[]) {
  try {
    const scheduled = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier);
    const { cancel, add } = diffSchedule(scheduled, planned);
    await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
    if (!add.length) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await ensureChannel();
    for (const r of add) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
      }).catch(() => {});
    }
  } catch {
    // notifications unavailable (web / tests)
  }
}

/** Bring scheduled reminders in line with the plan (serialised so calls never overlap). */
export function syncReminders(planned: PlannedReminder[]): Promise<void> {
  const next = (running ?? Promise.resolve()).then(() => apply(planned));
  running = next.finally(() => {
    if (running === next) running = null;
  });
  return next;
}

/** Ask for notification permission when the user turns a reminder on. */
export const allowReminders = () => ensureNotificationPermission();

/** Cancel every Kubat reminder (sign-out). */
export async function cancelAllReminders() {
  try {
    const ids = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier).filter((id) => id.startsWith(ID_PREFIX) || LEGACY_IDS.includes(id));
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  } catch {
    // unavailable
  }
}
