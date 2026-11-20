// Background tasks must be defined at module scope, before anything renders.
import '@/features/runs/task';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Text, ToastHost, UpdateBanner } from '@/components';
import { setupNotifications } from '@/features/workouts/logic/restNotifications';
import { isSupabaseConfigured } from '@/lib/env';
import { QUERY_CACHE_BUSTER, queryClient, queryPersister } from '@/lib/query';
import { startSyncLoop } from '@/lib/queue/sync';
import { startSessionListener, useSession } from '@/lib/session';
import { useUpdateChecks } from '@/lib/updates';
import { AppThemeProvider, spacing, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});
startSessionListener();
startSyncLoop();
setupNotifications();

function RootNavigator() {
  const { c, dark } = useTheme();
  const { session, loading } = useSession();
  useUpdateChecks();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync().catch(() => {});
  }, [loading]);

  const navTheme = {
    ...(dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(dark ? DarkTheme : DefaultTheme).colors,
      background: c.bg,
      card: c.surface,
      text: c.text,
      border: c.border,
      primary: c.accent,
    },
  };

  if (!isSupabaseConfigured) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}>
        <Text size="xl" weight="bold">
          Kubat isn&apos;t configured
        </Text>
        <Text color="textSecondary">
          EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY were missing when this bundle was built. Check the GitHub secrets and re-run the
          deploy workflow (see SETUP.md).
        </Text>
      </View>
    );
  }

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  const signedIn = !!session;
  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: c.bg },
          headerShadowVisible: false,
        }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <UpdateBanner />
      <ToastHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: queryPersister, buster: QUERY_CACHE_BUSTER, maxAge: 1000 * 60 * 60 * 24 * 7 }}>
          <AppThemeProvider>
            <RootNavigator />
          </AppThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
