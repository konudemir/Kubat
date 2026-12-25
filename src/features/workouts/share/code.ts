/** The part of a share link after "#": JSON as base64url (pure, tested through logic.ts and template.ts). */

/** Longer than any normal exercise or workout makes; stops junk links early. */
const MAX_CODE_CHARS = 100_000;

/** Object → base64url of its UTF-8 JSON (safe in a link and in chat apps). */
export function toCode(o: Record<string, unknown>): string {
  const bytes = encodeURIComponent(JSON.stringify(o)).replace(/%([0-9A-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The object in a code, or null when it isn't one (cut off, junk). */
export function fromCode(code: string | null | undefined): Record<string, unknown> | null {
  if (!code || code.length > MAX_CODE_CHARS) return null;
  try {
    const bytes = atob(code.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(code.length / 4) * 4, '='));
    return asObject(JSON.parse(decodeURIComponent(Array.from(bytes, (ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))));
  } catch {
    return null;
  }
}

export const asObject = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
