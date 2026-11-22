/** Pure (no storage imports, so it is testable): see localOwner.ts. */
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
