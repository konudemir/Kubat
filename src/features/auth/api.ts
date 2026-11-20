import { supabase } from '@/lib/supabase';

/** Turn Supabase auth errors into friendly messages. */
export function authMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first (check your inbox).';
  if (/network|fetch/i.test(msg)) return 'No connection. Check your internet and try again.';
  if (/password should be at least/i.test(msg)) return 'Password must be at least 6 characters.';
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
