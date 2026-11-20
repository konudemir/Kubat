/** Error thrown by the sync layer; `network` = retry later, don't count as failure. */
export class SyncError extends Error {
  network: boolean;
  code?: string;
  constructor(message: string, network: boolean, code?: string) {
    super(message);
    this.network = network;
    this.code = code;
  }
}

/** Heuristic: is this a connectivity problem (vs. a real server/validation error)? */
export function isNetworkErrorLike(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code && /^[0-9A-Z]{5}$|^PGRST/.test(err.code)) return false;
  return /network|fetch|timed? ?out|abort|connection|offline|ECONN|ENOTFOUND/i.test(err.message ?? '');
}
