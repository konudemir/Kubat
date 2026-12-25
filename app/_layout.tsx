import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfirmHost, SyncIssueBanner, Text, ToastHost, UpdateBanner } from '@/components';
import { useConsents } from '@/features/legal/api';
import { needsConsentScreen } from '@/features/legal/logic';
import { useLocalDataGuard } from '@/features/profile/account';
import { useProfileSync } from '@/features/profile/sync';
import { WhatsNewHost } from '@/features/whatsnew/WhatsNew';
import { setupNotifications } from '@/features/workouts/logic/restNotifications';
import { isSupabaseConfigured } from '@/lib/env';
import { t, useLang, useLangPref } from '@/lib/i18n';
import { startLangPersistence } from '@/lib/i18n/persist';
import { persistDehydrateOptions, QUERY_CACHE_BUSTER, queryClient, queryPersister } from '@/lib/query';
import { installCrashHandler } from '@/lib/crash';
import { startSyncLoop } from '@/lib/queue/sync';
import { startSessionListener, useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { useUpdateChecks } from '@/lib/updates';
import { AppThemeProvider, font, motion, spacing, useTheme, weight } from '@/theme';
import { FONT_FAMILY, INTER_FONTS, useFontsReady } from '@/theme/fonts';
import { router, useNavGuard } from '@/lib/nav';

// First: save any uncaught error to the on-device crash log (Profile → App → Crash log).
installCrashHandler();
void SplashScreen.preventAutoHideAsync().catch(() => {});
startLangPersistence();
startSessionListener();
startSyncLoop();
setupNotifications();

/** Load Inter at runtime (OTA-safe). Never blocks launch for more than 2.5 s. */
function useInter(): boolean {
  const [loaded, error] = useFonts(INTER_FONTS);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const tv = setTimeout(() => setTimedOut(true), 2500);
    return () => clearTimeout(tv);
  }, []);
  useEffect(() => {
    if (loaded) useFontsReady.setState({ ready: true });
  }, [loaded]);
  return loaded || !!error || timedOut;
}

function RootNavigator() {
  const { c, dark } = useTheme();
  const { session, loading: sessionLoading } = useSession();
  const fontsDone = useInter();
  const fontsReady = useFontsReady((s) => s.ready);
  useUpdateChecks();
  useNavGuard();
  const segments = useSegments();
  const userId = session?.user.id ?? null;
  // Another account's local data (cache, queue, drafts) is wiped before anything renders.
  const dataReady = useLocalDataGuard(userId);
  // Settings <-> profiles row, for every signed-in screen (onboarding and consent included).
  useProfileSync(dataReady);
  const langReady = useLangPref((s) => s.hydrated);
  // Changing the language re-mounts the navigator so every screen re-renders in it.
  const lang = useLang();
  const loading = sessionLoading || !fontsDone || !dataReady || !langReady;
  const hydratedFor = useSettings((s) => s.hydratedForUser);
  const onboardingDone = useSettings((s) => s.onboardingDone);
  // Onboarding: shown to any signed-in user whose profile says it isn't done
  // (existing accounts included). Waits until the profile row was pulled.
  const needsOnboarding = !!userId && hydratedFor === userId && !onboardingDone;
  const onOnboarding = segments[0] === 'onboarding';
  // Consent gate (before onboarding): required consents for the current document
  // versions, an updated Privacy Notice, or a withdrawn health-data consent.
  // Offline with nothing cached → not blocked (the check runs again when online).
  const consents = useConsents();
  const privacySeen = useSettings((s) => s.privacyNoticeSeen);
  const needsConsent = !!userId && !!consents.status && (needsConsentScreen(consents.status, privacySeen) || consents.status.healthWithdrawn);
  const onConsentFlow = ['consent', 'legal', 'delete-account', 'licenses'].includes(segments[0] ?? '');
  useEffect(() => {
    if (!loading && needsConsent && !onConsentFlow) router.replace('/consent');
  }, [loading, needsConsent, onConsentFlow]);
  useEffect(() => {
    if (!loading && !needsConsent && !onConsentFlow && needsOnboarding && !onOnboarding) router.replace('/onboarding');
  }, [loading, needsConsent, onConsentFlow, needsOnboarding, onOnboarding]);
  // Year of birth given at sign-up (age check) → profile, unless already set.
  const metaBirthYear = Number(session?.user.user_metadata?.birth_year) || null;
  useEffect(() => {
    const s = useSettings.getState();
    if (userId && hydratedFor === userId && metaBirthYear && !s.body.birthYear) s.set({ body: { ...s.body, birthYear: metaBirthYear } });
  }, [userId, hydratedFor, metaBirthYear]);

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
        <Text size="lg" weight="bold">
          {t('Kubat isn’t configured')}
        </Text>
        <Text color="textSecondary">
          {t('EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY were missing when this bundle was built. Check the GitHub secrets and re-run the deploy workflow (see SETUP.md).')}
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
        key={lang}
        screenOptions={{
          // One header everywhere: same color as the screen, centered semibold title, minimal back chevron.
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          headerTitleAlign: 'center',
          headerTitleStyle: { fontSize: font.md, ...(fontsReady ? { fontFamily: FONT_FAMILY.semibold } : { fontWeight: weight.semibold }) },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: c.bg },
          headerShadowVisible: false,
          animation: 'slide_from_right',
          animationDuration: motion.base,
        }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="profile" options={{ title: t('Profile') }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="consent" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        </Stack.Protected>
        {/* Legal texts are readable signed in and out (linked from sign-up). */}
        <Stack.Screen name="legal/[id]" options={{ title: '' }} />
        {/* An exercise someone shared by link: anyone can look at it. */}
        <Stack.Screen name="shared-exercise" options={{ title: '' }} />
        <Stack.Screen name="shared-workout" options={{ title: '' }} />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      {signedIn ? <WhatsNewHost blocked={needsConsent || onConsentFlow || needsOnboarding || onOnboarding} /> : null}
      <UpdateBanner />
      {signedIn ? <SyncIssueBanner /> : null}
      <ToastHost />
      <ConfirmHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: queryPersister, buster: QUERY_CACHE_BUSTER, maxAge: 1000 * 60 * 60 * 24 * 7, dehydrateOptions: persistDehydrateOptions }}>
          <AppThemeProvider>
            <RootNavigator />
          </AppThemeProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
