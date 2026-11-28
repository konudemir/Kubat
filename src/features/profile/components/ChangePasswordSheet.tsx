import { useState } from 'react';

import { Button, Input, Sheet, Text } from '@/components';
import { authMessage, changePassword } from '@/features/auth/api';
import { changePasswordError, passwordHint } from '@/features/auth/password';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';

/**
 * Profile → Account → Change password. Same rules as sign-up; the session stays,
 * so the user remains signed in. Works the same on Android and the web.
 */
export function ChangePasswordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setPw('');
    setPw2('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (busy) return;
    const invalid = changePasswordError(pw, pw2);
    if (invalid) return setError(invalid);
    setError(null);
    setBusy(true);
    try {
      await changePassword(pw);
      setBusy(false);
      setPw('');
      setPw2('');
      onClose();
      toast.success(t('Password changed. You’re still signed in.'));
    } catch (e) {
      setBusy(false);
      setError(authMessage(e));
    }
  };

  return (
    <Sheet visible={visible} onClose={close} title={t('Change password')}>
      <Input
        label={t('New password')}
        value={pw}
        onChangeText={(v) => {
          setPw(v);
          setError(null);
        }}
        secureTextEntry
        autoComplete="new-password"
        autoCapitalize="none"
        returnKeyType="next"
      />
      <Text size="sm" color="textSecondary">
        {passwordHint(pw)}
      </Text>
      <Input
        label={t('Confirm new password')}
        value={pw2}
        onChangeText={(v) => {
          setPw2(v);
          setError(null);
        }}
        secureTextEntry
        autoComplete="new-password"
        autoCapitalize="none"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
      />
      {error ? <Text color="danger">{error}</Text> : null}
      <Button title={t('Change password')} onPress={() => void submit()} loading={busy} />
    </Sheet>
  );
}
