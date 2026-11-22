/**
 * Daily weigh-in reminder: a repeating local notification (expo-notifications,
 * already in the app for the rest timer — no new permission or native code).
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';

const CHANNEL = 'reminders';
export const WEIGH_REMINDER_ID = 'kubat-weigh-in-reminder';

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT }).catch(() => {});
}

/** Schedule (or reschedule) the daily reminder. Returns false when notifications aren't allowed. */
export async function scheduleWeighReminder(hour: number, minute: number): Promise<boolean> {
  try {
    if (!(await ensureNotificationPermission())) return false;
    await ensureChannel();
    await cancelWeighReminder();
    await Notifications.scheduleNotificationAsync({
      identifier: WEIGH_REMINDER_ID,
      content: { title: 'Time to weigh in', body: 'Morning, after the bathroom, before eating or drinking.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelWeighReminder() {
  try {
    await Notifications.cancelScheduledNotificationAsync(WEIGH_REMINDER_ID);
  } catch {
    // nothing scheduled / unavailable
  }
}

/** "07:30" */
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Reminder times offered in the picker: 05:00 – 11:00 every 30 minutes. */
export function reminderTimes(): { hour: number; minute: number }[] {
  const out: { hour: number; minute: number }[] = [];
  for (let h = 5; h <= 11; h++) for (const m of [0, 30]) if (h < 11 || m === 0) out.push({ hour: h, minute: m });
  return out;
}
