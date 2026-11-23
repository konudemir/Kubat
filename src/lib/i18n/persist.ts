import AsyncStorage from '@react-native-async-storage/async-storage';

import { useLangPref, type LangPref } from './lang';

const KEY = 'kubat-lang';

/** Restore the saved language once, then save every change. Called at module scope in the root layout. */
export function startLangPersistence() {
  AsyncStorage.getItem(KEY)
    .then((v) => {
      if (v === 'en' || v === 'tr' || v === 'system') useLangPref.setState({ pref: v as LangPref });
    })
    .catch(() => {})
    .finally(() => useLangPref.setState({ hydrated: true }));
  useLangPref.subscribe((s, prev) => {
    if (s.pref !== prev.pref) void AsyncStorage.setItem(KEY, s.pref).catch(() => {});
  });
}
