import { getLocales } from 'expo-localization';
import { create } from 'zustand';

/** App language. Every screen (legal texts included) uses the same one. */
export type Lang = 'en' | 'tr';
/** User choice: follow the phone, or a fixed language. Device-only. */
export type LangPref = 'system' | Lang;

/**
 * The chosen language. Kept free of storage imports so pure modules (dates,
 * units) stay testable; ./persist.ts saves and restores it (root layout).
 */
export const useLangPref = create<{ pref: LangPref; hydrated: boolean; setPref: (p: LangPref) => void }>()((set) => ({
  pref: 'system',
  hydrated: false,
  setPref: (pref) => set({ pref }),
}));

/** Turkish phones get Turkish, everyone else English. */
export function phoneLang(): Lang {
  try {
    return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
  } catch {
    return 'en';
  }
}

export function resolveLang(pref: LangPref): Lang {
  return pref === 'system' ? phoneLang() : pref;
}

/** The language right now (usable outside React). */
export function currentLang(): Lang {
  return resolveLang(useLangPref.getState().pref);
}

/** Same, as a hook: re-renders when the language changes. */
export function useLang(): Lang {
  return resolveLang(useLangPref((s) => s.pref));
}

/** BCP-47 locale for Intl / toLocale* calls. */
export function localeTag(lang: Lang = currentLang()): string {
  return lang === 'tr' ? 'tr-TR' : 'en-GB';
}
