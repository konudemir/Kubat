/**
 * Chunked key-value storage on top of a small-value store (SecureStore warns
 * above ~2 KB; a Supabase session is bigger). Pure over the `KV` interface, tested.
 * Layout: `<key>__n` = chunk count, `<key>__0` … `<key>__{n-1}` = parts.
 * `legacy` (AsyncStorage) is read once and migrated, so nobody is signed out by the switch.
 */
export type KV = {
  get: (k: string) => Promise<string | null>;
  set: (k: string, v: string) => Promise<void>;
  del: (k: string) => Promise<void>;
};

export const CHUNK = 1800;
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');
const countKey = (key: string) => `${safe(key)}__n`;
const partKey = (key: string, i: number) => `${safe(key)}__${i}`;

export function chunkedStore(kv: KV, legacy?: KV) {
  async function read(key: string): Promise<string | null> {
    const n = Number(await kv.get(countKey(key)));
    if (!(n > 0)) return null;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const p = await kv.get(partKey(key, i));
      if (p === null) return null; // torn write: treat as missing
      parts.push(p);
    }
    return parts.join('');
  }

  async function removeItem(key: string): Promise<void> {
    const n = Number(await kv.get(countKey(key)));
    await kv.del(countKey(key));
    for (let i = 0; i < (n > 0 ? n : 0); i++) await kv.del(partKey(key, i));
    if (legacy) await legacy.del(key);
  }

  async function setItem(key: string, value: string): Promise<void> {
    const old = Number(await kv.get(countKey(key)));
    const n = Math.max(1, Math.ceil(value.length / CHUNK));
    for (let i = 0; i < n; i++) await kv.set(partKey(key, i), value.slice(i * CHUNK, (i + 1) * CHUNK));
    await kv.set(countKey(key), String(n));
    for (let i = n; i < (old > 0 ? old : 0); i++) await kv.del(partKey(key, i));
  }

  async function getItem(key: string): Promise<string | null> {
    const v = await read(key);
    if (v !== null || !legacy) return v;
    const old = await legacy.get(key);
    if (old === null) return null;
    await setItem(key, old);
    await legacy.del(key);
    return old;
  }

  return { getItem, setItem, removeItem };
}
