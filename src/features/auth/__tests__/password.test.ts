import { passwordError, passwordHint, passwordStrength } from '../password';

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
