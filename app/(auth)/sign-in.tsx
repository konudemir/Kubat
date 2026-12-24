import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, Text } from '@/components';
import { authMessage, isValidEmail, signIn } from '@/features/auth/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const submit = async () => {
    if (!isValidEmail(email)) return setError(t('Enter a valid email.'));
    if (!password) return setError(t('Enter your password.'));
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (e) {
      setUnconfirmed(/email not confirmed/i.test(e instanceof Error ? e.message : String(e)));
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Welcome back')} subtitle={t('Workouts, food and progress — all in Kubat.')}>
      <Input label={t('Email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <Input label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} />
      {error ? <Text color="danger">{error}</Text> : null}
      {unconfirmed ? <Button title={t('Enter confirmation code')} variant="secondary" onPress={() => router.push({ pathname: '/confirm-email', params: { email: email.trim() } })} /> : null}
      <Button title={t('Sign in')} onPress={submit} loading={busy} large />
      <View style={{ alignItems: 'center', gap: spacing.md, marginTop: spacing.sm }}>
        <Link href="/forgot-password">
          <Text color="accent">{t('Forgot password?')}</Text>
        </Link>
        <Link href="/sign-up">
          <Text color="textSecondary">
            {t('No account?')} <Text color="accent" weight="semibold">{t('Sign up')}</Text>
          </Text>
        </Link>
      </View>
    </AuthShell>
  );
}
