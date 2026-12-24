import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Text } from '@/components';
import { authMessage, isValidEmail, signUp } from '@/features/auth/api';
import { AuthShell } from '@/features/auth/AuthShell';
import { passwordError, passwordHint } from '@/features/auth/password';
import { ConsentCheck } from '@/features/legal/components/ConsentCheck';
import { legalLang, lt } from '@/features/legal/lang';
import { checkBirthYear, CURRENT_VERSIONS, signupMetadata, type ConsentType } from '@/features/legal/logic';
import { useSettings } from '@/lib/settings';
import { BUILD_LABEL } from '@/lib/version';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/**
 * Sign-up with the legal mechanics: year of birth (18+, only the year is kept) and
 * three SEPARATE, unticked checkboxes — (a) Terms (required), (b) Privacy Notice
 * read (acknowledgement, optional), (c) explicit consent for health data (required).
 * The choices travel as sign-up metadata; a DB trigger re-checks them and writes
 * the `consents` rows with document versions and the app version.
 */
export default function SignUp() {
  const lang = legalLang();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [checked, setChecked] = useState<Partial<Record<ConsentType, boolean>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (tv: ConsentType) => setChecked((c) => ({ ...c, [tv]: !c[tv] }));
  const year = checkBirthYear(birthYear);
  const requiredGiven = !!checked.terms && !!checked.health_consent;

  const submit = async () => {
    if (!isValidEmail(email)) return setError(t('Enter a valid email.'));
    const pwError = passwordError(password);
    if (pwError) return setError(pwError);
    if (password !== password2) return setError(t('Passwords don’t match.'));
    if (!year.ok) return setError(lt(lang, year.reason === 'under18' ? 'under18' : 'birthYearInvalid'));
    if (!requiredGiven) return setError(lt(lang, 'needRequired'));
    setBusy(true);
    setError(null);
    try {
      const given = (['terms', 'privacy', 'health_consent'] as const).filter((tv) => checked[tv]);
      const signedIn = await signUp(email, password, signupMetadata(year.year, given, lang, BUILD_LABEL));
      // The Privacy Notice was offered here; don't show it again as "updated".
      useSettings.getState().set({ privacyNoticeSeen: CURRENT_VERSIONS.privacy });
      // Email confirmation is on: continue with the 6-digit code from the email.
      if (!signedIn) router.replace({ pathname: '/confirm-email', params: { email: email.trim() } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/database error saving new user/i.test(msg) ? lt(lang, 'signupFailed') : authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Create account')} subtitle={t('Your workouts, meals and progress, synced to your account.')}>
      <Input label={t('Email')} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Input label={t('Password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Text size="sm" color="textSecondary">
        {passwordHint(password)}
      </Text>
      <Input label={t('Confirm password')} value={password2} onChangeText={setPassword2} secureTextEntry />
      <Input label={lt(lang, 'birthYear')} value={birthYear} onChangeText={(tv) => setBirthYear(tv.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="1990" />
      <Text size="sm" color={birthYear.length === 4 && !year.ok && year.reason === 'under18' ? 'danger' : 'textSecondary'}>
        {birthYear.length === 4 && !year.ok && year.reason === 'under18' ? lt(lang, 'under18') : lt(lang, 'birthYearHint')}
      </Text>
      <Card style={{ gap: spacing.lg }}>
        <ConsentCheck lang={lang} doc="terms" required checked={!!checked.terms} onToggle={() => toggle('terms')} label={lt(lang, 'checkTerms')} />
        <ConsentCheck lang={lang} doc="privacy" required={false} checked={!!checked.privacy} onToggle={() => toggle('privacy')} label={lt(lang, 'checkPrivacy')} />
        <ConsentCheck lang={lang} doc="health_consent" required checked={!!checked.health_consent} onToggle={() => toggle('health_consent')} label={lt(lang, 'checkHealth')} />
      </Card>
      {error ? <Text color="danger">{error}</Text> : null}
      <Button title={t('Sign up')} onPress={submit} loading={busy} disabled={!requiredGiven || !year.ok} large />
      <View style={{ alignItems: 'center', marginTop: spacing.sm }}>
        <Link href="/sign-in">
          <Text color="textSecondary">
            {t('Have an account?')} <Text color="accent" weight="semibold">{t('Sign in')}</Text>
          </Text>
        </Link>
      </View>
    </AuthShell>
  );
}
