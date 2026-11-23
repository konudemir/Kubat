/**
 * GPS tracking via expo-location background updates + an Android
 * foreground service (persistent notification). One code path for
 * foreground and background: every fix goes through the task in task.ts.
 */
import * as Location from 'expo-location';
import { Linking } from 'react-native';

import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { darkColors } from '@/theme/tokens';
import { formatDistance } from '@/lib/units';
import { GPS_DISTANCE_INTERVAL_M, GPS_TIME_INTERVAL_MS, NOTIFICATION_REFRESH_MS, RUN_TASK } from './config';
import { activeSeconds, useRunStore } from './state/run';
import { t } from '@/lib/i18n';

export type PermissionState = { foreground: boolean; background: boolean; canAskAgain: boolean };

export async function getPermissionState(): Promise<PermissionState> {
  const fg = await Location.getForegroundPermissionsAsync();
  const bg = await Location.getBackgroundPermissionsAsync();
  return { foreground: fg.granted, background: bg.granted, canAskAgain: fg.canAskAgain };
}

export async function requestForeground(): Promise<boolean> {
  const r = await Location.requestForegroundPermissionsAsync();
  return r.granted;
}

/** Must be called after foreground permission is granted (Android opens settings). */
export async function requestBackground(): Promise<boolean> {
  const r = await Location.requestBackgroundPermissionsAsync();
  return r.granted;
}

export function openAppSettings() {
  void Linking.openSettings();
}

function notificationText(): { title: string; body: string } {
  const s = useRunStore.getState();
  const unit = useSettings.getState().units.distance;
  const label = s.activity === 'walk' ? t('Walk') : t('Run');
  const dist = formatDistance(s.distance, unit);
  const time = formatDuration(activeSeconds(s));
  return {
    title: s.status === 'paused' ? t('{activity} paused', { activity: label }) : `Kubat · ${t('{activity} in progress', { activity: label })}`,
    body: `${time} · ${dist}`,
  };
}

function options(): Location.LocationTaskOptions {
  const n = notificationText();
  return {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: GPS_TIME_INTERVAL_MS,
    distanceInterval: GPS_DISTANCE_INTERVAL_M,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: n.title,
      notificationBody: n.body,
      notificationColor: darkColors.accent,
      killServiceOnDestroy: false,
    },
  };
}

export async function isTracking(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(RUN_TASK);
  } catch {
    return false;
  }
}

export async function startTracking() {
  await Location.startLocationUpdatesAsync(RUN_TASK, options());
  useRunStore.getState().markNotified(Date.now());
}

export async function stopTracking() {
  if (await isTracking()) await Location.stopLocationUpdatesAsync(RUN_TASK);
}

/** Refresh the foreground-service notification text (throttled). */
export async function maybeRefreshNotification(force = false) {
  const s = useRunStore.getState();
  if (s.status === 'idle' || !NOTIFICATION_REFRESH_MS) return;
  const now = Date.now();
  if (!force && now - s.lastNotificationAt < NOTIFICATION_REFRESH_MS) return;
  s.markNotified(now);
  try {
    if (await isTracking()) await Location.startLocationUpdatesAsync(RUN_TASK, options());
  } catch {
    // ignore — notification text is cosmetic
  }
}

/** After an app restart mid-run: make sure GPS updates are running again. */
export async function ensureTrackingIfActive() {
  const s = useRunStore.getState();
  if (s.status === 'idle') return;
  const perm = await getPermissionState();
  if (!perm.foreground) return;
  if (!(await isTracking())) await startTracking();
}
