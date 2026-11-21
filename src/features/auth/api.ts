import { supabase } from '@/lib/supabase';
import { MIN_PASSWORD_LENGTH } from './password';

/** Turn Supabase auth errors into friendly messages. */
export function authMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first (check your inbox).';
  if (/network|fetch/i.test(msg)) return 'No connection. Check your internet and try again.';
  if (/password should be at least|weak password|password.*(short|weak)/i.test(msg)) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters and not too easy to guess.`;
  if (/rate limit|too many requests|for security purposes/i.test(msg)) return 'Too many attempts. Wait a minute and try again.';
  if (/token has expired|otp.*(expired|invalid)|invalid.*(otp|token)/i.test(msg)) return 'That code is wrong or expired. Request a new one.';
  if (/already registered/i.test(msg)) return 'That email already has an account — sign in instead.';
  return msg;
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

/** Returns true if a session was created immediately (email confirmation off). */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw error;
  return Boolean(data.session);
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

export async function signOut() {
  await supabase.auth.signOut();
}

export const isValidEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());
