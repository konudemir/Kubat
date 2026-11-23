import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, Text } from '@/components';
import { authMessage, isValidEmail, resetPasswordWithCode, sendPasswordReset } from '@/features/auth/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { passwordError, passwordHint } from '@/features/auth/password';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

/**
 * Two-step reset: (1) email a recovery code, (2) enter code + new password.
 * Requires the Supabase "Reset Password" email template to include {{ .Token }}
 * (see SETUP.md).
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!isValidEmail(email)) return setError(t('Enter a valid email.'));
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (code.trim().length < 6) return setError(t('Enter the code from the email.'));
    const pwError = passwordError(password);
    if (pwError) return setError(pwError);
    setBusy(true);
    setError(null);
    try {
      await resetPasswordWithCode(email, code, password); // signs you in on success
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Reset password')} subtitle={sent ? t('We sent a code to {email}.', { email }) : t('We’ll email you a reset code.')}>
      <Input label={t('Email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" editable={!sent} />
      {sent ? (
        <>
          <Input label={t('Code from email')} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={10} />
          <Input label={t('New password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
          <Text size="sm" color="textSecondary">
            {passwordHint(password)}
          </Text>
        </>
      ) : null}
      {error ? <Text color="danger">{error}</Text> : null}
      <Button title={sent ? t('Set new password') : t('Send code')} onPress={sent ? reset : send} loading={busy} large />
      <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
        <Link href="/sign-in">
          <Text color="accent">{t('Back to sign in')}</Text>
        </Link>
      </View>
    </AuthShell>
  );
}
