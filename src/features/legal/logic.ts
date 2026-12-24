/**
 * Consent + age logic (pure, tested in __tests__/logic.test.ts).
 * Document versions come from /legal (bundled by `npm run legal`); when a
 * version changes, consentStatus() reports it missing and the app asks the
 * user to accept again (app/consent.tsx).
 */
import { MIN_KCAL } from '@/features/onboarding/logic/plan';
import { LEGAL_DOCS } from './data/documents.generated';
import type { LegalLang } from './types';
import { cmp } from '@/lib/order';

export type ConsentType = 'terms' | 'privacy' | 'health_consent' | 'ai_notice';
export type ConsentAction = 'accepted' | 'acknowledged' | 'withdrawn';

/** A row of the `consents` table (only the fields the logic needs). */
export type ConsentRecord = {
  type: string;
  action: string;
  document_version: string;
  created_at: string;
  locale?: string | null;
  app_version?: string;
};

/** Version of the one-time "Log with AI" notice. Bump when its text changes materially. */
export const AI_NOTICE_VERSION = '2026-11-21';

export const CURRENT_VERSIONS: Record<ConsentType, string> = {
  terms: LEGAL_DOCS.terms.version,
  privacy: LEGAL_DOCS.privacy.version,
  health_consent: LEGAL_DOCS.health_consent.version,
  ai_notice: AI_NOTICE_VERSION,
};

/** The action that counts as "given" for each type. */
export const GIVEN_ACTION: Record<ConsentType, ConsentAction> = {
  terms: 'accepted',
  privacy: 'acknowledged',
  health_consent: 'accepted',
  ai_notice: 'acknowledged',
};

/**
 * Needed to use the app: sign-up checkboxes (a) Terms and (c) explicit health-data
 * consent. (b) Privacy Notice is an acknowledgement, not a consent: recorded when
 * ticked, never required.
 */
export const REQUIRED: ConsentType[] = ['terms', 'health_consent'];

export type ConsentStatus = {
  /** Required items not given for the CURRENT document version (re-accept needed). */
  missing: ConsentType[];
  /** Latest health-data consent row is a withdrawal. */
  healthWithdrawn: boolean;
  /** The current Privacy Notice version was acknowledged. */
  privacyCurrent: boolean;
  /** The current AI notice was acknowledged. */
  aiNotice: boolean;
  /** Latest row per type (for Profile → Privacy). */
  latest: Partial<Record<ConsentType, ConsentRecord>>;
};

export function consentStatus(rows: readonly ConsentRecord[], versions: Record<ConsentType, string> = CURRENT_VERSIONS): ConsentStatus {
  const latest: Partial<Record<ConsentType, ConsentRecord>> = {};
  // Stable: later rows (by time, then by position) win.
  const sorted = rows.map((r, i) => ({ r, i })).sort((a, b) => cmp(a.r.created_at ?? '', b.r.created_at ?? '') || a.i - b.i);
  for (const { r } of sorted) if (r.type in GIVEN_ACTION) latest[r.type as ConsentType] = r;
  const given = (tv: ConsentType) => {
    const l = latest[tv];
    return !!l && l.action === GIVEN_ACTION[tv] && l.document_version === versions[tv];
  };
  return {
    missing: REQUIRED.filter((tv) => !given(tv)),
    healthWithdrawn: latest.health_consent?.action === 'withdrawn',
    privacyCurrent: given('privacy'),
    aiNotice: given('ai_notice'),
    latest,
  };
}

export type NewConsent = { type: ConsentType; action: ConsentAction; document_version: string; locale: LegalLang; app_version: string };

/** Rows to insert when the user gives these items now. */
export function consentRows(types: readonly ConsentType[], lang: LegalLang, appVersion: string, versions = CURRENT_VERSIONS): NewConsent[] {
  return types.map((type) => ({ type, action: GIVEN_ACTION[type], document_version: versions[type], locale: lang, app_version: appVersion }));
}

/**
 * Should the consent screen open? When a required item is missing for the current
 * version, or the Privacy Notice changed since the user last saw it on this device
 * (`privacySeen`), so an updated notice is always shown once.
 */
export function needsConsentScreen(s: ConsentStatus, privacySeen: string | null, versions = CURRENT_VERSIONS): boolean {
  return s.missing.length > 0 || (!s.privacyCurrent && privacySeen !== versions.privacy);
}

/** Sign-up metadata: the DB trigger checks it (18+, required consents) and writes the consent rows. */
export function signupMetadata(birthYear: number, given: readonly ConsentType[], lang: LegalLang, appVersion: string, versions = CURRENT_VERSIONS) {
  return {
    birth_year: birthYear,
    consents: given.map((type) => ({ type, action: GIVEN_ACTION[type], version: versions[type], locale: lang, app_version: appVersion })),
  };
}

// ---- age -----------------------------------------------------------------------

export const MIN_AGE = 18;

/** Latest birth year allowed (only the year is stored, so "turns 18 this year" counts as 18). */
export const maxBirthYear = (now: Date = new Date()) => now.getFullYear() - MIN_AGE;

export type BirthYearCheck = { ok: true; year: number } | { ok: false; reason: 'invalid' | 'under18' };

export function checkBirthYear(input: string | number | null | undefined, now: Date = new Date()): BirthYearCheck {
  const s = String(input ?? '').trim();
  if (!/^\d{4}$/.test(s)) return { ok: false, reason: 'invalid' };
  const year = Number(s);
  if (year < 1900 || year > now.getFullYear()) return { ok: false, reason: 'invalid' };
  if (year > maxBirthYear(now)) return { ok: false, reason: 'under18' };
  return { ok: true, year };
}

// ---- calorie safety ------------------------------------------------------------

/** Lowest daily calories Kubat recommends (same floors as the plan: 1200 f / 1500 m; unknown sex → 1200). */
export function calorieFloor(sex: 'male' | 'female' | null | undefined): number {
  return sex ? MIN_KCAL[sex] : MIN_KCAL.female;
}

/** True when a manually set calorie target is below the safety floor. */
export const belowCalorieFloor = (kcal: number, sex: 'male' | 'female' | null | undefined) => kcal > 0 && kcal < calorieFloor(sex);
