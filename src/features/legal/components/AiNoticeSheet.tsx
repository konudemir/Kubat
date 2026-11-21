import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Sheet, Text } from '@/components';
import { toast } from '@/lib/toast';
import { recordConsents } from '../api';
import { legalLang, lt } from '../lang';

/**
 * One-time third-party disclosure before the first "Log with AI": meal text goes
 * to Anthropic, nothing else. Acknowledgement is stored in `consents` (ai_notice),
 * so it shows once per account (and again if the notice version changes).
 */
export function AiNoticeSheet({ visible, onClose, onAccepted }: { visible: boolean; onClose: () => void; onAccepted: () => void }) {
  const lang = legalLang();
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    setBusy(true);
    try {
      await recordConsents(['ai_notice'], lang);
      onClose();
      onAccepted();
    } catch {
      toast.error(lt(lang, 'saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={lt(lang, 'aiNoticeTitle')}>
      <Text color="textSecondary">{lt(lang, 'aiNoticeBody')}</Text>
      <Text
        size="sm"
        weight="semibold"
        color="accent"
        onPress={() => {
          onClose();
          router.push({ pathname: '/legal/[id]', params: { id: 'privacy' } });
        }}>
        {lt(lang, 'aiNoticeMore')}
      </Text>
      <Button title={lt(lang, 'aiNoticeOk')} onPress={() => void accept()} loading={busy} large />
    </Sheet>
  );
}
