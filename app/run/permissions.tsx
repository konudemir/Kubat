import { Icon } from '@/components/Icon';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components';
import { getPermissionState, openAppSettings, requestBackground, requestForeground, type PermissionState } from '@/features/runs/tracking';
import { ensureNotificationPermission } from '@/features/workouts/logic/restNotifications';
import { control, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';

/** Explains and requests location permissions: foreground first, then background ("Allow all the time"). */
export default function RunPermissions() {
  const { c } = useTheme();
  const [state, setState] = useState<PermissionState | null>(null);
  const refresh = () => void getPermissionState().then(setState);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (state?.foreground && state.background) router.replace('/run/active');
  }, [state]);

  const step1 = async () => {
    await ensureNotificationPermission(); // Android 13+: needed to show the tracking notification
    const ok = await requestForeground();
    if (!ok) refresh();
    else refresh();
  };
  const step2 = async () => {
    await requestBackground();
    refresh();
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Location access') }} />
      <Screen>
        <View style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg }}>
          <Icon name="navigation" size={control.lg} color={c.workouts} />
          <Text size="lg" weight="bold" align="center">
            {t('Kubat needs your location to record runs')}
          </Text>
          <Text color="textSecondary" align="center">
            {t('GPS is used only while you record a run or walk, to draw your route and measure distance and pace. Nothing is tracked otherwise.')}
          </Text>
        </View>
        <Card style={{ gap: spacing.sm }}>
          <Text weight="bold">{`1 · ${t('While using the app')}${state?.foreground ? ` · ${t('done')}` : ''}`}</Text>
          <Text color="textSecondary" size="sm">
            {t('Lets Kubat read GPS while the app is open.')}
          </Text>
          {!state?.foreground ? <Button title={t('Allow location')} onPress={step1} /> : null}
        </Card>
        <Card style={{ gap: spacing.sm, opacity: state?.foreground ? 1 : 0.5 }}>
          <Text weight="bold">{`2 · ${t('Allow all the time')}${state?.background ? ` · ${t('done')}` : ''}`}</Text>
          <Text color="textSecondary" size="sm">
            {t('Keeps recording with the screen off or when you switch apps. Android will open a settings page — choose “Allow all the time”. A notification shows while a run is recording.')}
          </Text>
          {state?.foreground && !state.background ? <Button title={t('Allow in background')} onPress={step2} /> : null}
        </Card>
        {state && !state.canAskAgain && !state.foreground ? (
          <Button title={t('Open app settings')} variant="secondary" onPress={openAppSettings} />
        ) : null}
        {state?.foreground && !state.background ? (
          <Button title={t('Continue without background (screen must stay on)')} variant="ghost" onPress={() => router.replace('/run/active')} />
        ) : null}
      </Screen>
    </>
  );
}
