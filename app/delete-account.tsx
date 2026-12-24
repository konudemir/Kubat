import { Stack } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Input, Screen, Text } from '@/components';
import { ExportSheet } from '@/features/export/ExportSheet';
import { deleteAccount } from '@/features/legal/api';
import { deleteWordMatches } from '@/features/legal/display';
import { legalLang, lt } from '@/features/legal/lang';
import { useQueue } from '@/lib/queue/store';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { router } from '@/lib/nav';

/**
 * Permanent account deletion: export first (offered), type DELETE (Turkish: SİL), then the
 * delete-account Edge Function removes every row and the auth user; this
 * device is cleared and signed out.
 */
export default function DeleteAccountScreen() {
  const lang = legalLang();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const pending = useQueue((s) => s.ops.length);
  const word = lt(lang, 'deleteWord');
  const ready = deleteWordMatches(typed, lang);

  const run = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const r = await deleteAccount();
    setBusy(false);
    if (r.ok) {
      toast.success(lt(lang, 'deleteDone'));
      router.replace('/');
      return;
    }
    setError(r.offline ? lt(lang, 'deleteOffline') : lt(lang, 'deleteFailed', { message: r.message }));
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: lt(lang, 'deleteTitle') }} />
      <Text>{lt(lang, 'deleteIntro')}</Text>
      <Button title={lt(lang, 'deleteExportFirst')} icon="download" variant="secondary" onPress={() => setExportOpen(true)} />
      <Card style={{ gap: spacing.md }}>
        <Input label={lt(lang, 'deleteTypeLabel', { word })} value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} placeholder={word} />
        {pending ? (
          <Text size="sm" color="textSecondary">
            {lt(lang, 'deleteNotSynced', { count: pending })}
          </Text>
        ) : null}
        {error ? <Text color="danger">{error}</Text> : null}
        <Button title={busy ? lt(lang, 'deleting') : lt(lang, 'deleteButton')} variant="danger" icon="trash" onPress={() => void run()} disabled={!ready} loading={busy} large />
      </Card>
      <ExportSheet visible={exportOpen} onClose={() => setExportOpen(false)} />
    </Screen>
  );
}
