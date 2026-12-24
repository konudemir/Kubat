/**
 * Compare ISO dates / timestamps / ids for sort(). Same order as localeCompare
 * for these strings, but many times faster on the phone (localeCompare goes
 * through the system's language service for every pair). Use localeCompare /
 * Intl.Collator only for names people read.
 */
export const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
