import { changePasswordError, passwordError, passwordHint, passwordStrength } from '../password';

describe('password rules', () => {
  it('needs at least 8 characters', () => {
    expect(passwordStrength('abc12')).toBe('too-short');
    expect(passwordError('abc1234')).toMatch(/8 characters/);
    expect(passwordHint('abc')).toMatch(/5 more/);
  });
  it('rates common and single-class passwords as weak', () => {
    expect(passwordStrength('password1')).toBe('weak');
    expect(passwordStrength('aaaaaaaaaa')).toBe('weak');
    expect(passwordStrength('abcdefghij')).toBe('weak');
    expect(passwordError('Password123')).not.toBeNull();
  });
  it('accepts mixed passwords and rates long varied ones strong', () => {
    expect(passwordStrength('blue7horse')).toBe('fair');
    expect(passwordError('blue7horse')).toBeNull();
    expect(passwordStrength('Blue7horse!')).toBe('strong');
    expect(passwordStrength('correct horse battery')).toBe('strong'); // long passphrases are fine
  });
});

describe('change password form', () => {
  it('asks for a new password when empty', () => {
    expect(changePasswordError('', '')).toMatch(/Enter a new password/);
  });
  it('uses the same rules as sign-up', () => {
    expect(changePasswordError('abc1234', 'abc1234')).toMatch(/8 characters/);
    expect(changePasswordError('password1', 'password1')).toMatch(/too easy/);
    expect(changePasswordError('aaaaaaaaaa', 'aaaaaaaaaa')).toBe(passwordError('aaaaaaaaaa'));
  });
  it('needs the confirmation to match', () => {
    expect(changePasswordError('blue7horse', '')).toMatch(/again to confirm/);
    expect(changePasswordError('blue7horse', 'blue7horsE')).toMatch(/match/);
    expect(changePasswordError('blue7horse', 'blue7horse ')).toMatch(/match/);
  });
  it('accepts a valid matching password', () => {
    expect(changePasswordError('blue7horse', 'blue7horse')).toBeNull();
    expect(changePasswordError('Blue7horse!', 'Blue7horse!')).toBeNull();
  });
  it('checks the rules before the confirmation', () => {
    expect(changePasswordError('short', 'other')).toMatch(/8 characters/);
  });
});
