import { currentLang, type Lang } from './lang';
import { TR } from './tr';

export { currentLang, localeTag, phoneLang, resolveLang, useLang, useLangPref, type Lang, type LangPref } from './lang';

type Vars = Record<string, string | number>;

function fill(s: string, vars?: Vars): string {
  if (!vars) return s;
  let out = s;
  for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

/**
 * Translate. The key IS the English text ("Start workout", "{n} sets"), so code
 * stays readable and English needs no table. Turkish lives in ./tr/*.ts.
 * A test checks every literal t()/tk()/tp() key has a Turkish entry.
 */
export function t(en: string, vars?: Vars, lang: Lang = currentLang()): string {
  return fill(lang === 'tr' ? (TR[en] ?? englishOf(en)) : englishOf(en), vars);
}

/**
 * Keys may carry a context after "|" when one English word needs different
 * Turkish in different places ("Workouts|tab" shows "Workouts" in English).
 */
function englishOf(key: string): string {
  const i = key.indexOf('|');
  return i < 0 ? key : key.slice(0, i);
}

/** Mark a string for translation without translating it yet (constants; call t() on it at render). */
export function tk<S extends string>(en: S): S {
  return en;
}

/**
 * Count-dependent text: tp(n, '{n} set', '{n} sets'). Turkish never pluralizes
 * after a number, so it uses the translation of the plural form.
 */
export function tp(n: number, one: string, other: string, vars?: Vars, lang: Lang = currentLang()): string {
  const all = { n, ...vars };
  if (lang === 'tr') return t(other, all, lang);
  return fill(n === 1 ? one : other, all);
}
