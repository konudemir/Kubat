import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from './storage';

/**
 * Which account the data stored on this device belongs to (query cache,
 * offline queue, drafts, settings). When a DIFFERENT account signs in, all of
 * it is wiped before any screen renders, so one person's health data or
 * queued writes can never show up in (or be replayed into) another account.
 * See features/profile/account.ts `useLocalDataGuard`.
 */
export const useLocalOwner = create<{ owner: string | null }>()(
  persist(() => ({ owner: null as string | null }), { name: 'kubat-local-owner', storage: zustandStorage, version: 1 }),
);

export type OwnerDecision = 'ready' | 'adopt' | 'wipe';

/**
 * Pure: what to do when `userId` is signed in and the device's data belongs to `owner`.
 * `legacyUser` = settings.hydratedForUser from builds before the owner record existed.
 */
export function ownerDecision(userId: string, owner: string | null, legacyUser: string | null): OwnerDecision {
  if (owner === userId) return 'ready';
  if (owner === null && (legacyUser === null || legacyUser === userId)) return 'adopt';
  return 'wipe';
}
