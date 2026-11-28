import { supabase } from '@/lib/supabase';
import { MIN_PASSWORD_LENGTH } from './password';
import { currentLang, t } from '@/lib/i18n';

/** Turn Supabase auth errors into friendly messages. */
export function authMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  if (/invalid login credentials/i.test(msg)) return t('Wrong email or password.');
  if (/email not confirmed/i.test(msg)) return t('Please confirm your email first (check your inbox).');
  if (/network|fetch/i.test(msg)) return t('No connection. Check your internet and try again.');
  if (/different from the old password|same_password/i.test(msg)) return t('That’s your current password. Pick a new one.');
  if (/reauthentication/i.test(msg)) return t('For security, sign out and use “Forgot password?” to set a new password.');
  if (/auth session missing|session.*(expired|not found)|not authenticated/i.test(msg)) return t('You’re signed out. Sign in again and retry.');
  if (/password should be at least|weak password|password.*(short|weak)/i.test(msg)) return t('Password must be at least {n} characters and not too easy to guess.', { n: MIN_PASSWORD_LENGTH });
  if (/rate limit|too many requests|for security purposes/i.test(msg)) return t('Too many attempts. Wait a minute and try again.');
  if (/token has expired|otp.*(expired|invalid)|invalid.*(otp|token)/i.test(msg)) return t('That code is wrong or expired. Request a new one.');
  if (/already registered/i.test(msg)) return t('That email already has an account — sign in instead.');
  // Unknown server text is English: show it only in English.
  return currentLang() === 'tr' ? t('Something went wrong. Try again.') : msg;
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

/**
 * Returns true if a session was created immediately (email confirmation off).
 * `data` = sign-up metadata (birth year + consents); a database trigger refuses the
 * account without the required consents or under 18 (see the consents migration).
 */
export async function signUp(email: string, password: string, data: Record<string, unknown>): Promise<boolean> {
  const { data: res, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data } });
  if (error) throw error;
  return Boolean(res.session);
}

/** Confirm a new account with the 6-digit code from the confirmation e-mail (signs in on success). */
export async function verifySignupCode(email: string, code: string) {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error) throw error;
}

/** Send the sign-up confirmation e-mail again. */
export async function resendSignupCode(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw error;
}

/** Verify the 6-digit recovery code from the email, then set a new password. */
export async function resetPasswordWithCode(email: string, code: string, newPassword: string) {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
  if (error) throw error;
  const { error: e2 } = await supabase.auth.updateUser({ password: newPassword });
  if (e2) throw e2;
}

/**
 * Change the signed-in user's password. Supabase keeps the current session, so the
 * user stays logged in. Validate with `changePasswordError` first.
 */
export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export const isValidEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());
