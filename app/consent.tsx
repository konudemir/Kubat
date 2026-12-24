import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { recordConsents, useConsents } from '@/features/legal/api';
import { ConsentCheck } from '@/features/legal/components/ConsentCheck';
import { legalLang, lt } from '@/features/legal/lang';
import { CURRENT_VERSIONS, type ConsentType } from '@/features/legal/logic';
import { signOutEverywhere } from '@/features/profile/account';
import { useSettings } from '@/lib/settings';
import { spacing } from '@/theme';
import { router } from '@/lib/nav';

/**
 * Consent gate (root layout redirects here). Shown when:
 * - (a) Terms or (c) health-data consent is missing for the current document version
 *   (existing accounts after this update, or after a document version change), or
 * - the Privacy Notice changed since it was last shown on this device, or
 * - the health-data consent was withdrawn: the app is paused → export, delete account or give again.
 */
export default function ConsentScreen() {
  const lang = legalLang();
  const { status } = useConsents();
  const [checked, setChecked] = useState<Partial<Record<ConsentType, boolean>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [giveAgain, setGiveAgain] = useState(false);

  const missing = status?.missing ?? [];
  const toggle = (tv: ConsentType) => setChecked((c) => ({ ...c, [tv]: !c[tv] }));
  const canContinue = missing.every((tv) => checked[tv]);

  const submit = async () => {
    if (!canContinue) return setError(lt(lang, 'needRequired'));
    setBusy(true);
    setError(null);
    try {
      const types = (['terms', 'privacy', 'health_consent'] as const).filter((tv) => checked[tv]);
      await recordConsents(types, lang);
      useSettings.getState().set({ privacyNoticeSeen: CURRENT_VERSIONS.privacy });
      router.replace('/');
    } catch {
      setError(lt(lang, 'saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (status?.healthWithdrawn && !giveAgain) {
    return (
      <Screen safeTop>
        <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
        <Text size="xl" weight="bold">
          {lt(lang, 'withdrawnTitle')}
        </Text>
        <Text color="textSecondary">{lt(lang, 'withdrawnBody')}</Text>
        <Button title={lt(lang, 'exportData')} icon="download" variant="secondary" onPress={() => setExportOpen(true)} />
        <Button title={lt(lang, 'deleteAccount')} icon="trash" variant="danger" onPress={() => router.push('/delete-account')} />
        <Button title={lt(lang, 'giveAgain')} variant="ghost" onPress={() => setGiveAgain(true)} />
        <Button title={lt(lang, 'signOut')} variant="ghost" onPress={() => void signOutEverywhere()} />
        <ExportSheet visible={exportOpen} onClose={() => setExportOpen(false)} />
      </Screen>
    );
  }

  return (
    <Screen safeTop>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <Text size="xl" weight="bold">
        {lt(lang, 'consentTitle')}
      </Text>
      <Text color="textSecondary">{lt(lang, 'consentIntro')}</Text>
      <Card style={{ gap: spacing.lg }}>
        {/* Only what is missing for the current versions; the Privacy Notice tick stays optional. */}
        {missing.includes('terms') ? (
          <ConsentCheck lang={lang} doc="terms" required checked={!!checked.terms} onToggle={() => toggle('terms')} label={lt(lang, 'checkTerms')} />
        ) : null}
        {!status?.privacyCurrent ? (
          <ConsentCheck lang={lang} doc="privacy" required={false} checked={!!checked.privacy} onToggle={() => toggle('privacy')} label={lt(lang, 'checkPrivacy')} />
        ) : null}
        {missing.includes('health_consent') ? (
          <ConsentCheck lang={lang} doc="health_consent" required checked={!!checked.health_consent} onToggle={() => toggle('health_consent')} label={lt(lang, 'checkHealth')} />
        ) : null}
      </Card>
      {error ? <Text color="danger">{error}</Text> : null}
      <View style={{ gap: spacing.sm }}>
        <Button title={busy ? lt(lang, 'saving') : lt(lang, 'continue')} onPress={() => void submit()} loading={busy} disabled={!canContinue} large />
        <Button title={lt(lang, 'signOut')} variant="ghost" onPress={() => void signOutEverywhere()} />
      </View>
    </Screen>
  );
}
