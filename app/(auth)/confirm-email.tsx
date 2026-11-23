import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, Text } from '@/components';
import { authMessage, isValidEmail, resendSignupCode, verifySignupCode } from '@/features/auth/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

/**
 * Confirm a new account with the 6-digit code from the e-mail (email confirmation is ON).
 * Requires the Supabase "Confirm signup" e-mail template to include {{ .Token }} (SETUP.md).
 * Clicking the link in the e-mail also works; then just sign in.
 */
export default function ConfirmEmail() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const confirm = async () => {
    if (!isValidEmail(email)) return setError(t('Enter a valid email.'));
    if (code.trim().length < 6) return setError(t('Enter the code from the email.'));
    setBusy(true);
    setError(null);
    try {
      await verifySignupCode(email, code); // signs you in on success
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!isValidEmail(email)) return setError(t('Enter a valid email.'));
    setError(null);
    try {
      await resendSignupCode(email);
      setInfo(t('We sent a new code. Check your inbox and spam folder.'));
    } catch (e) {
      setError(authMessage(e));
    }
  };

  return (
    <AuthShell title={t('Confirm your email')} subtitle={t('Enter the 6-digit code we emailed you to finish creating your account.')}>
      <Input label={t('Email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Input label={t('Code from email')} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={10} autoComplete="one-time-code" onSubmitEditing={confirm} />
      {error ? <Text color="danger">{error}</Text> : null}
      {info ? <Text color="success">{info}</Text> : null}
      <Button title={t('Confirm')} onPress={confirm} loading={busy} large />
      <View style={{ alignItems: 'center', gap: spacing.md, marginTop: spacing.sm }}>
        <Button title={t('Send a new code')} variant="ghost" onPress={() => void resend()} />
        <Link href="/sign-in">
          <Text color="accent">{t('Back to sign in')}</Text>
        </Link>
      </View>
    </AuthShell>
  );
}
