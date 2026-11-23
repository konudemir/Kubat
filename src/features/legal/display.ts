import { STRINGS } from './strings';
import type { LegalLang } from './types';

/**
 * A document version for display: "2026-11-21-draft" -> "2026-11-21 (draft)" /
 * "2026-11-21 (taslak)", so no English word shows up in Turkish.
 */
export function versionLabel(version: string, lang: LegalLang): string {
  const m = /^(.*?)-draft$/.exec(version);
  return m ? `${m[1]} (${STRINGS[lang].draftSuffix})` : version;
}

/**
 * Whether the typed confirmation word matches the one for this language
 * ("DELETE" / "SİL"). Case-insensitive; in Turkish both "SİL" and "SIL"
 * (non-Turkish keyboard) count.
 */
export function deleteWordMatches(typed: string, lang: LegalLang): boolean {
  const tv = typed.trim();
  if (lang === 'tr') {
    const up = tv.toLocaleUpperCase('tr-TR');
    return up === 'SİL' || tv.toUpperCase() === 'SIL';
  }
  return tv.toUpperCase() === STRINGS.en.deleteWord;
}
