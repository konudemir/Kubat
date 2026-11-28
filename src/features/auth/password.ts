import { t } from '@/lib/i18n';
/**
 * Password rules (pure, tested). The server enforces the same minimum: set
 * Supabase → Authentication → Policies → "Minimum password length" to 8 (see SETUP.md).
 */
export const MIN_PASSWORD_LENGTH = 8;

export type PasswordStrength = 'too-short' | 'weak' | 'fair' | 'strong';

const COMMON = ['password', '12345678', '123456789', 'qwertyui', 'qwerty123', '11111111', 'iloveyou', 'sifre123', 'parola12', 'kubat123'];

/** Rough strength: length + character variety, common passwords are weak. */
export function passwordStrength(pw: string): PasswordStrength {
  if (pw.length < MIN_PASSWORD_LENGTH) return 'too-short';
  const lower = pw.toLowerCase();
  if (COMMON.some((c) => lower.includes(c)) || /^(.)\1+$/.test(pw)) return 'weak';
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  if (pw.length >= 14 && classes >= 2) return 'strong';
  if (pw.length >= 10 && classes >= 3) return 'strong';
  if (classes >= 2) return 'fair';
  return 'weak';
}

/** Hint shown under the password field while typing. */
export function passwordHint(pw: string): string {
  switch (passwordStrength(pw)) {
    case 'too-short':
      return pw ? t('At least {n} characters ({left} more).', { n: MIN_PASSWORD_LENGTH, left: MIN_PASSWORD_LENGTH - pw.length }) : t('At least {n} characters.', { n: MIN_PASSWORD_LENGTH });
    case 'weak':
      return t('Weak: avoid common words and repeats. Mix letters, numbers and symbols.');
    case 'fair':
      return t('OK. Longer (10+) with numbers or symbols is stronger.');
    case 'strong':
      return t('Strong password.');
  }
}

/** Error to show on submit, or null when the password can be used. */
export function passwordError(pw: string): string | null {
  if (pw.length < MIN_PASSWORD_LENGTH) return t('Password must be at least {n} characters.', { n: MIN_PASSWORD_LENGTH });
  if (passwordStrength(pw) === 'weak') return t('That password is too easy to guess. Try a longer one with numbers or symbols.');
  return null;
}

/**
 * Error for the Profile → Change password form, or null when it can be saved.
 * Same rules as sign-up (`passwordError`) plus the confirmation must match.
 */
export function changePasswordError(pw: string, confirmPw: string): string | null {
  if (!pw) return t('Enter a new password.');
  const rule = passwordError(pw);
  if (rule) return rule;
  if (!confirmPw) return t('Type the new password again to confirm it.');
  if (pw !== confirmPw) return t('Passwords don’t match.');
  return null;
}
