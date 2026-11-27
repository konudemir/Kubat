import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t } from '@/lib/i18n';

const CHANNEL = 'rest-timer';
let notifId: string | null = null;

/** Configure foreground display + Android channel. Call once at startup. */
export function setupNotifications() {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      void Notifications.setNotificationChannelAsync(CHANNEL, {
        name: t('Rest timer'),
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 400, 200, 400],
        sound: 'default',
      }).catch(() => {});
    }
  } catch {
    // notifications unavailable (web / tests)
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  // Web: browsers can't schedule local notifications, so never ask for the permission
  // (the in-app rest countdown and fasting ring still work).
  if (Platform.OS === 'web') return false;
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

/** Schedule the "rest finished" notification (fires even if app is backgrounded). */
export async function scheduleRestDone(seconds: number, exerciseName?: string) {
  await cancelRestDone();
  if (seconds <= 0) return;
  try {
    notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: t('Rest finished'),
        body: exerciseName ? t('Time for your next set of {name}.', { name: exerciseName }) : t('Time for your next set.'),
        sound: 'default',
        vibrate: [0, 400, 200, 400],
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, Math.round(seconds)), channelId: CHANNEL },
    });
  } catch {
    notifId = null;
  }
}

export async function cancelRestDone() {
  if (!notifId) return;
  const id = notifId;
  notifId = null;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // ignore
  }
}
