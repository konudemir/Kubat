import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Card, Label, ListItem, Rows, Screen, Text } from '@/components';
import { useConsents, withdrawHealthConsent } from '@/features/legal/api';
import { versionLabel } from '@/features/legal/display';
import { legalLang, lt } from '@/features/legal/lang';
import { CURRENT_VERSIONS, type ConsentRecord, type ConsentType } from '@/features/legal/logic';
import { deleteAllMyData } from '@/features/profile/account';
import { confirm } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { router } from '@/lib/nav';

function when(iso: string, lang: string) {
  try {
    return new Date(iso).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Label style={{ paddingHorizontal: spacing.lg }}>{title}</Label>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <Rows inset>{children}</Rows>
      </Card>
    </View>
  );
}

/** Profile → Privacy: what was accepted and when, every document, withdraw consent, deletion options. */
export default function PrivacyScreen() {
  const lang = legalLang();
  const { status } = useConsents();
  const [busy, setBusy] = useState(false);

  const describe = (tv: ConsentType): string => {
    const r: ConsentRecord | undefined = status?.latest[tv];
    if (!r) return lt(lang, 'notYet');
    if (r.action === 'withdrawn') return lt(lang, 'withdrawnOn', { date: when(r.created_at, lang) });
    const base = lt(lang, r.action === 'accepted' ? 'acceptedOn' : 'acknowledgedOn', { date: when(r.created_at, lang), version: versionLabel(r.document_version, lang) });
    return r.document_version === CURRENT_VERSIONS[tv] ? base : `${base} · ${lt(lang, 'outdated')}`;
  };

  const withdraw = async () => {
    if (!(await confirm(lt(lang, 'withdrawConfirmTitle'), lt(lang, 'withdrawConfirmBody'), lt(lang, 'withdrawConfirm')))) return;
    try {
      await withdrawHealthConsent(lang);
      router.replace('/consent'); // paused state: export → delete account (or give again)
    } catch {
      toast.error(lt(lang, 'saveFailed'));
    }
  };

  const deleteData = async () => {
    if (!(await confirm(lt(lang, 'deleteAllData'), lt(lang, 'deleteAllDataSub'), lt(lang, 'deleteConfirm')))) return;
    if (!(await confirm(lt(lang, 'deleteAllSureTitle'), lt(lang, 'deleteAllSureBody'), lt(lang, 'deleteAllSureConfirm')))) return;
    setBusy(true);
    try {
      await deleteAllMyData();
      toast.success(lt(lang, 'deleteAllDone'));
    } catch {
      toast.error(lt(lang, 'deleteAllFailed'));
    } finally {
      setBusy(false);
    }
  };

  const open = (id: string) => router.push({ pathname: '/legal/[id]', params: { id } });

  return (
    <Screen>
      <Stack.Screen options={{ title: lt(lang, 'privacyTitle') }} />
      <Section title={lt(lang, 'privacyStatus')}>
        <ListItem icon="file-text" title={lt(lang, 'docTerms')} subtitle={describe('terms')} onPress={() => open('terms')} />
        <ListItem icon="shield" title={lt(lang, 'docPrivacy')} subtitle={describe('privacy')} onPress={() => open('privacy')} />
        <ListItem icon="check-circle" title={lt(lang, 'docHealth')} subtitle={describe('health_consent')} onPress={() => open('health_consent')} />
        <ListItem icon="sparkles" title={lt(lang, 'aiNoticeRow')} subtitle={describe('ai_notice')} />
      </Section>
      <Section title={lt(lang, 'documents')}>
        <ListItem icon="book-open" title={lt(lang, 'docLicenses')} onPress={() => router.push('/licenses')} />
      </Section>
      <Section title={lt(lang, 'yourData')}>
        {status && !status.healthWithdrawn ? (
          <ListItem icon="x" title={lt(lang, 'withdrawTitle')} subtitle={lt(lang, 'withdrawSub')} onPress={() => void withdraw()} />
        ) : null}
        <ListItem icon="trash" danger title={busy ? lt(lang, 'deleting') : lt(lang, 'deleteAllData')} subtitle={lt(lang, 'deleteAllDataSub')} onPress={() => void deleteData()} chevron={false} />
        <ListItem icon="trash" danger title={lt(lang, 'deleteAccount')} subtitle={lt(lang, 'deleteAccountSub')} onPress={() => router.push('/delete-account')} />
      </Section>
      <Text size="xs" color="textMuted" align="center">
        {lt(lang, 'contact')}
      </Text>
    </Screen>
  );
}
