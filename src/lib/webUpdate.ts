/**
 * Web "OTA": a deploy to Cloudflare Pages changes the hashed entry script in index.html.
 * On launch / when the tab becomes visible again, fetch index.html and compare it with the
 * script this page was loaded from; a different one = a newer version (reload to apply).
 */

const ENTRY = /\/_expo\/static\/js\/web\/entry-[0-9a-f]+\.js/;

/** Pure: the hashed entry bundle path in an index.html (null if none). */
export function entryScriptOf(html: string): string | null {
  return ENTRY.exec(html)?.[0] ?? null;
}

type WebDoc = { scripts: ArrayLike<{ src: string }>; location: { origin: string; reload: () => void } };
const webDoc = () => (globalThis as unknown as { document?: WebDoc }).document;

/** The entry bundle the running page was loaded from (null in dev / tests). */
function currentEntry(): string | null {
  const doc = webDoc();
  if (!doc) return null;
  for (const s of Array.from(doc.scripts)) {
    const m = entryScriptOf(s.src);
    if (m) return m;
  }
  return null;
}

/** 'ready' when the server has a newer build, 'up-to-date' otherwise. Throws on network errors. */
export async function checkWebUpdate(): Promise<'ready' | 'up-to-date'> {
  const doc = webDoc();
  const current = currentEntry();
  if (!doc || !current) return 'up-to-date';
  const res = await fetch(`${doc.location.origin}/?v=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const latest = entryScriptOf(await res.text());
  return latest && latest !== current ? 'ready' : 'up-to-date';
}

export function reloadWebApp() {
  webDoc()?.location.reload();
}
