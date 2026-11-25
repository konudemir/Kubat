import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { BUILD_LABEL } from '../version';
import { addCrashEntry, parseCrashLog, toCrashEntry, type CrashEntry } from './logic';

export type { CrashEntry } from './logic';

const KEY = 'kubat-crashlog';

/** In-memory copy for the Crash log screen; the source of truth is AsyncStorage. */
export const useCrashLog = create<{ entries: CrashEntry[]; loaded: boolean }>()(() => ({ entries: [], loaded: false }));

async function load(): Promise<CrashEntry[]> {
  try {
    const entries = parseCrashLog(await AsyncStorage.getItem(KEY));
    useCrashLog.setState({ entries, loaded: true });
    return entries;
  } catch {
    useCrashLog.setState({ loaded: true });
    return useCrashLog.getState().entries;
  }
}

/** Store an error. Resolves once it is on disk (so a fatal error is saved before the app closes). */
export async function recordError(err: unknown, fatal: boolean, source: string): Promise<void> {
  try {
    const entry = toCrashEntry(err, fatal, source, BUILD_LABEL);
    const base = useCrashLog.getState().loaded ? useCrashLog.getState().entries : await load();
    const entries = addCrashEntry(base, entry);
    useCrashLog.setState({ entries, loaded: true });
    await AsyncStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // Logging must never cause another error.
  }
}

export async function clearCrashLog(): Promise<void> {
  useCrashLog.setState({ entries: [], loaded: true });
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

type ErrorUtilsLike = {
  getGlobalHandler: () => (error: unknown, isFatal?: boolean) => void;
  setGlobalHandler: (h: (error: unknown, isFatal?: boolean) => void) => void;
};

let installed = false;

/**
 * Catch every uncaught JS error (including errors that worklets forward from the
 * UI thread to JS), save it, then hand it to React Native's normal handler.
 * For a fatal error the save is awaited (max 1.5 s) before the app closes.
 * Native (Java/C++) crashes never reach JS and are not captured.
 */
export function installCrashHandler() {
  if (installed) return;
  installed = true;
  void load();
  const eu = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (!eu) return;
  const previous = eu.getGlobalHandler();
  eu.setGlobalHandler((error, isFatal) => {
    const saved = recordError(error, !!isFatal, 'js');
    if (!isFatal) {
      previous(error, isFatal);
      return;
    }
    const timeout = new Promise<void>((r) => setTimeout(r, 1500));
    void Promise.race([saved, timeout]).finally(() => previous(error, isFatal));
  });
}
