/**
 * Crash log entries (pure, tested). Errors are kept ON THIS DEVICE ONLY
 * (never sent anywhere) so the owner can read them in Profile → App → Crash log
 * and paste them into a Claude session.
 */
export type CrashEntry = {
  id: string;
  /** ISO time the error happened. */
  at: string;
  /** true = the app was closing because of it. */
  fatal: boolean;
  /** Where it was caught: 'js' (global handler), 'tab-swipe', … */
  source: string;
  name: string;
  message: string;
  stack: string;
  /** BUILD_LABEL of the running bundle. */
  build: string;
};

export const MAX_ENTRIES = 20;
const MAX_MESSAGE = 500;
const MAX_STACK = 4000;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Normalise anything thrown into an entry (Error, string, object, null). */
export function toCrashEntry(err: unknown, fatal: boolean, source: string, build: string, now: Date = new Date()): CrashEntry {
  let name = 'Error';
  let message = '';
  let stack = '';
  if (err instanceof Error) {
    name = err.name || 'Error';
    message = err.message;
    stack = err.stack ?? '';
  } else if (typeof err === 'string') {
    message = err;
  } else {
    try {
      message = JSON.stringify(err) ?? String(err);
    } catch {
      message = String(err);
    }
  }
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    at: now.toISOString(),
    fatal,
    source,
    name: clip(name, 80),
    message: clip(message || '(no message)', MAX_MESSAGE),
    stack: clip(stack, MAX_STACK),
    build,
  };
}

/** Newest first, at most MAX_ENTRIES. */
export function addCrashEntry(list: readonly CrashEntry[], entry: CrashEntry): CrashEntry[] {
  return [entry, ...list].slice(0, MAX_ENTRIES);
}

/** Read the stored JSON defensively (bad data = empty log, never a crash). */
export function parseCrashLog(raw: string | null): CrashEntry[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v
      .filter((e): e is CrashEntry => !!e && typeof e === 'object' && typeof (e as CrashEntry).message === 'string' && typeof (e as CrashEntry).at === 'string')
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

/** Plain text for Copy (paste into a Claude session to debug). */
export function crashLogText(list: readonly CrashEntry[]): string {
  return list
    .map((e) => [`[${e.at}] ${e.fatal ? 'FATAL' : 'error'} · ${e.source} · build ${e.build}`, `${e.name}: ${e.message}`, e.stack].filter(Boolean).join('\n'))
    .join('\n\n');
}
