/**
 * OTA update handling (expo-updates + EAS Update, channel "preview").
 * - On launch and when returning to foreground: check -> fetch -> mark ready.
 * - UpdateBanner shows "Update ready — tap to restart" (reloadAsync).
 * - Profile shows the current update info (getUpdateInfo).
 */
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';

import { env } from './env';
import { BUILD_LABEL } from './version';
import { checkWebUpdate, reloadWebApp } from './webUpdate';
import { t } from '@/lib/i18n';

type UpdateState = {
  status: 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error' | 'disabled';
  lastCheckedAt: number | null;
  error: string | null;
};

export const useUpdateState = create<UpdateState>()(() => ({
  status: Updates.isEnabled || WEB ? 'idle' : 'disabled',
  lastCheckedAt: null,
  error: null,
}));

/** The web app updates by reloading the page (webUpdate.ts), not through expo-updates. */
const WEB = Platform.OS === 'web';

let inFlight: Promise<void> | null = null;

/** Check for an update and download it if available. Safe to call often. */
export function checkAndFetchUpdate(): Promise<void> {
  if (WEB && !__DEV__) return checkWeb();
  if (!Updates.isEnabled || __DEV__) {
    useUpdateState.setState({ status: 'disabled' });
    return Promise.resolve();
  }
  if (useUpdateState.getState().status === 'ready') return Promise.resolve();
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      useUpdateState.setState({ status: 'checking', error: null });
      const res = await Updates.checkForUpdateAsync();
      if (res.isAvailable) {
        useUpdateState.setState({ status: 'downloading' });
        const fetched = await Updates.fetchUpdateAsync();
        useUpdateState.setState({ status: fetched.isNew ? 'ready' : 'up-to-date' });
      } else {
        useUpdateState.setState({ status: 'up-to-date' });
      }
    } catch (e) {
      useUpdateState.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    } finally {
      useUpdateState.setState({ lastCheckedAt: Date.now() });
      inFlight = null;
    }
  })();
  return inFlight;
}

function checkWeb(): Promise<void> {
  if (useUpdateState.getState().status === 'ready') return Promise.resolve();
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      useUpdateState.setState({ status: 'checking', error: null });
      useUpdateState.setState({ status: await checkWebUpdate() });
    } catch (e) {
      useUpdateState.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    } finally {
      useUpdateState.setState({ lastCheckedAt: Date.now() });
      inFlight = null;
    }
  })();
  return inFlight;
}

export async function applyUpdate() {
  if (WEB) return reloadWebApp();
  try {
    await Updates.reloadAsync();
  } catch {
    // ignore: reload not possible in dev
  }
}

/** Mount once (root layout): checks on launch + every return to foreground. */
export function useUpdateChecks() {
  useEffect(() => {
    void checkAndFetchUpdate();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void checkAndFetchUpdate();
    });
    return () => sub.remove();
  }, []);
}

export type UpdateInfo = {
  buildLabel: string;
  appVersion: string;
  updateId: string;
  updateMessage: string;
  createdAt: string;
  channel: string;
  runtimeVersion: string;
  isEmbedded: boolean;
  commit: string;
};

export function getUpdateInfo(): UpdateInfo {
  const created = Updates.createdAt;
  return {
    buildLabel: BUILD_LABEL,
    appVersion: Constants.expoConfig?.version ?? '?',
    updateId: WEB ? 'web' : Updates.updateId ? Updates.updateId.slice(0, 8) : 'embedded',
    updateMessage: env.updateMessage || (Updates.isEmbeddedLaunch && !WEB ? t('(built into APK)') : '—'),
    createdAt: created ? created.toLocaleString() : '—',
    channel: WEB ? 'web' : (Updates.channel ?? '—'),
    runtimeVersion: Updates.runtimeVersion ? Updates.runtimeVersion.slice(0, 12) : '—',
    isEmbedded: Updates.isEmbeddedLaunch,
    commit: env.commitSha || '—',
  };
}
