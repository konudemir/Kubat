import { useState } from 'react';
import { View } from 'react-native';

import { answerConfirm, useConfirm, type ConfirmRequest } from '@/lib/confirm';
import { spacing } from '@/theme';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { t } from '@/lib/i18n';

/** Renders `confirm()` requests as a Kubat sheet (mount once in the root layout). */
export function ConfirmHost() {
  const current = useConfirm((s) => s.current);
  // keep the last request's text while the sheet animates out
  const [shown, setShown] = useState<ConfirmRequest | null>(current);
  if (current && current !== shown) setShown(current);
  const r = current ?? shown;
  return (
    <Sheet visible={!!current} onClose={() => answerConfirm(false)} title={r?.title} subtitle={r?.message || undefined} hideClose>
      <View style={{ gap: spacing.sm }}>
        <Button title={r?.confirmText ?? 'OK'} variant={r?.destructive ? 'danger' : 'primary'} large onPress={() => answerConfirm(true)} />
        <Button title={t('Cancel')} variant="secondary" large onPress={() => answerConfirm(false)} />
      </View>
    </Sheet>
  );
}
