import { useLocalSearchParams, type Href } from 'expo-router';
import { Linking, Platform } from 'react-native';

import { Button, EmptyState, Text } from '@/components';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { appLink } from './logic';

/** Code of the link that opened this screen: web links carry it after "#" (never sent to the server), the app link in ?d=. */
export function useShareCode(): string | undefined {
  const params = useLocalSearchParams<{ d?: string; '#'?: string }>();
  return params.d ?? params['#'] ?? (Platform.OS === 'web' ? window.location.hash.slice(1) : undefined);
}

export function BrokenLink() {
  return (
    <>
      <EmptyState icon="dumbbell" title={t('This link doesn’t work')} message={t('Part of it may be missing, or it needs a newer Kubat. Ask for the link again.')} />
      <Button title={t('Go to Kubat')} variant="secondary" onPress={() => router.replace('/')} />
    </>
  );
}

export function SignInHint({ text }: { text: string }) {
  return (
    <>
      <Text color="textSecondary">{text}</Text>
      <Button title={t('Sign in')} large onPress={() => router.push('/sign-in')} />
    </>
  );
}

/** Only in an Android browser: the same link in the installed app. */
export function OpenInApp({ code, path }: { code: string; path?: string }) {
  if (Platform.OS !== 'web' || !/Android/i.test(navigator.userAgent)) return null;
  return <Button title={t('Open in the Android app')} icon="link" variant="secondary" onPress={() => void Linking.openURL(appLink(code, path)).catch(() => {})} />;
}

/** Leave the shared screen for `page`. Opened straight from a link, the Workouts tab goes underneath so there is a way back. */
export function openFromLink(page: Href) {
  if (router.canGoBack()) return router.replace(page);
  router.replace('/workouts');
  setTimeout(() => router.push(page), 0);
}
