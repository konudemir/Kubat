import { currentLang } from '@/lib/i18n/lang';

import type { LegalLang } from './types';
import { STRINGS, type LegalStringKey } from './strings';

/**
 * Language of the legal screens and documents = the app language
 * (Profile → Preferences → Language; default follows the phone).
 */
export function legalLang(): LegalLang {
  return currentLang();
}

/** Translate a legal-screen string (with {name} placeholders). */
export function lt(lang: LegalLang, key: LegalStringKey, vars?: Record<string, string | number>): string {
  let s: string = STRINGS[lang][key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
