import { getLocales } from 'expo-localization';

import type { LegalLang } from './types';
import { STRINGS, type LegalStringKey } from './strings';

/**
 * Language of the legal screens and documents. The app UI is English; legal
 * texts follow the phone language: Turkish phones get Turkish, everyone else English.
 */
export function legalLang(): LegalLang {
  try {
    return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
  } catch {
    return 'en';
  }
}

/** Translate a legal-screen string (with {name} placeholders). */
export function lt(lang: LegalLang, key: LegalStringKey, vars?: Record<string, string | number>): string {
  let s: string = STRINGS[lang][key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
