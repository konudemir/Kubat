import { needsConsentScreen, belowCalorieFloor, checkBirthYear, consentRows, consentStatus, CURRENT_VERSIONS, maxBirthYear, signupMetadata, type ConsentRecord } from '../logic';

const V = { terms: 't1', privacy: 'p1', health_consent: 'h1', ai_notice: 'a1' };
const row = (type: string, action: string, document_version: string, created_at: string): ConsentRecord => ({ type, action, document_version, created_at });
const all = (t = '2026-01-01T00:00:00Z') => [row('terms', 'accepted', 't1', t), row('privacy', 'acknowledged', 'p1', t), row('health_consent', 'accepted', 'h1', t)];

describe('consent versioning', () => {
  it('nothing given → (a) terms and (c) health consent missing; (b) privacy is not required', () => {
    expect(consentStatus([], V).missing).toEqual(['terms', 'health_consent']);
    expect(consentStatus([], V).privacyCurrent).toBe(false);
  });
  it('a changed Privacy Notice opens the consent screen once per version (acknowledged or seen)', () => {
    const s = consentStatus(all(), { ...V, privacy: 'p2' });
    expect(s.missing).toEqual([]);
    expect(needsConsentScreen(s, null, { ...V, privacy: 'p2' })).toBe(true);
    expect(needsConsentScreen(s, 'p2', { ...V, privacy: 'p2' })).toBe(false);
    expect(needsConsentScreen(consentStatus(all(), V), null, V)).toBe(false);
  });
  it('everything at the current version → nothing missing', () => {
    expect(consentStatus(all(), V)).toMatchObject({ missing: [], healthWithdrawn: false, aiNotice: false });
  });
  it('a new document version must be accepted again', () => {
    expect(consentStatus(all(), { ...V, terms: 't2' }).missing).toEqual(['terms']);
    expect(consentStatus(all(), { ...V, privacy: 'p2', health_consent: 'h2' }).missing).toEqual(['health_consent']);
  });
  it('re-accepting the new version clears it', () => {
    const rows = [...all(), row('terms', 'accepted', 't2', '2026-02-01T00:00:00Z')];
    expect(consentStatus(rows, { ...V, terms: 't2' }).missing).toEqual([]);
  });
  it('a withdrawal of the health consent wins over the earlier acceptance', () => {
    const rows = [...all(), row('health_consent', 'withdrawn', 'h1', '2026-03-01T00:00:00Z')];
    const s = consentStatus(rows, V);
    expect(s.healthWithdrawn).toBe(true);
    expect(s.missing).toEqual(['health_consent']);
    // giving it again later restores it
    const again = consentStatus([...rows, row('health_consent', 'accepted', 'h1', '2026-04-01T00:00:00Z')], V);
    expect(again).toMatchObject({ missing: [], healthWithdrawn: false });
  });
  it('rows in any order: the latest timestamp counts', () => {
    const rows = [row('health_consent', 'withdrawn', 'h1', '2026-03-01T00:00:00Z'), ...all('2026-01-01T00:00:00Z')];
    expect(consentStatus(rows, V).healthWithdrawn).toBe(true);
  });
  it('the AI notice is tracked per version', () => {
    expect(consentStatus([row('ai_notice', 'acknowledged', 'a1', '2026-01-01T00:00:00Z')], V).aiNotice).toBe(true);
    expect(consentStatus([row('ai_notice', 'acknowledged', 'a0', '2026-01-01T00:00:00Z')], V).aiNotice).toBe(false);
  });
  it('builds rows and sign-up metadata with versions, language and app version', () => {
    expect(consentRows(['terms', 'health_consent'], 'tr', '2026-11-21.13', V)).toEqual([
      { type: 'terms', action: 'accepted', document_version: 't1', locale: 'tr', app_version: '2026-11-21.13' },
      { type: 'health_consent', action: 'accepted', document_version: 'h1', locale: 'tr', app_version: '2026-11-21.13' },
    ]);
    const m = signupMetadata(1990, ['terms', 'privacy', 'health_consent'], 'en', 'b', V);
    expect(m.birth_year).toBe(1990);
    expect(m.consents.map((c) => `${c.type}:${c.action}:${c.version}`)).toEqual(['terms:accepted:t1', 'privacy:acknowledged:p1', 'health_consent:accepted:h1']);
  });
  it('current versions come from the bundled documents', () => {
    expect(CURRENT_VERSIONS.terms).toMatch(/^\d{4}-\d{2}-\d{2}/);
  });
});

describe('age gate', () => {
  const now = new Date('2026-11-21T12:00:00Z');
  it('blocks under 18 using only the year', () => {
    expect(maxBirthYear(now)).toBe(2008);
    expect(checkBirthYear('2008', now)).toEqual({ ok: true, year: 2008 });
    expect(checkBirthYear('2009', now)).toEqual({ ok: false, reason: 'under18' });
  });
  it('rejects nonsense', () => {
    for (const v of ['', '19', 'abcd', '1850', '2030', null]) expect(checkBirthYear(v, now).ok).toBe(false);
  });
});

describe('calorie floor warning', () => {
  it('uses the plan floors (1200 f / 1500 m, 1200 unknown)', () => {
    expect(belowCalorieFloor(1400, 'male')).toBe(true);
    expect(belowCalorieFloor(1400, 'female')).toBe(false);
    expect(belowCalorieFloor(1100, null)).toBe(true);
    expect(belowCalorieFloor(1500, 'male')).toBe(false);
  });
});

describe('legal strings', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { STRINGS } = require('../strings') as typeof import('../strings');
  it('exist in English and Turkish for every key', () => {
    expect(Object.keys(STRINGS.tr).sort()).toEqual(Object.keys(STRINGS.en).sort());
    for (const v of Object.values(STRINGS.tr)) expect(v.trim()).not.toBe('');
  });
  it('the disclaimer is the exact required text', () => {
    expect(STRINGS.en.disclaimer).toBe(
      'Kubat is not a medical device and doesn’t give medical advice. Consult a professional before changing diet or training, especially with a health condition, pregnancy, or a history of eating disorders.',
    );
  });
});
