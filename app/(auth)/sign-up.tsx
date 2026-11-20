import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input, Text } from '@/components';
import { authMessage, isValidEmail, signUp } from '@/features/auth/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { spacing } from '@/theme';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    if (!isValidEmail(email)) return setError('Enter a valid email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== password2) return setError("Passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      const signedIn = await signUp(email, password);
      if (!signedIn) setInfo('Account created. Check your email to confirm it, then sign in.');
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Your data syncs to your own Supabase project.">
      <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Input label="Confirm password" value={password2} onChangeText={setPassword2} secureTextEntry onSubmitEditing={submit} />
      {error ? <Text color="danger">{error}</Text> : null}
      {info ? <Text color="success">{info}</Text> : null}
      <Button title="Sign up" onPress={submit} loading={busy} large />
      <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
        <Link href="/sign-in">
          <Text color="textSecondary">
            Have an account? <Text color="accent" weight="semibold">Sign in</Text>
          </Text>
        </Link>
      </View>
    </AuthShell>
  );
}
