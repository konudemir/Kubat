import { CHUNK, chunkedStore, type KV } from '../chunkedStore';

const mem = (): KV & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v), del: async (k) => void m.delete(k) };
};

describe('chunkedStore', () => {
  it('round-trips a value larger than one chunk', async () => {
    const kv = mem();
    const s = chunkedStore(kv);
    const big = 'x'.repeat(CHUNK * 2 + 10);
    await s.setItem('sb-abc-auth-token', big);
    expect(kv.m.get('sb-abc-auth-token__n')).toBe('3');
    expect(await s.getItem('sb-abc-auth-token')).toBe(big);
  });
  it('shrinking removes the extra parts; remove clears everything', async () => {
    const kv = mem();
    const s = chunkedStore(kv);
    await s.setItem('k', 'y'.repeat(CHUNK * 3));
    await s.setItem('k', 'short');
    expect([...kv.m.keys()].sort()).toEqual(['k__0', 'k__n']);
    expect(await s.getItem('k')).toBe('short');
    await s.removeItem('k');
    expect(kv.m.size).toBe(0);
    expect(await s.getItem('k')).toBeNull();
  });
  it('migrates a session from the old storage once', async () => {
    const kv = mem();
    const legacy = mem();
    legacy.m.set('sb-abc-auth-token', '{"access_token":"t"}');
    const s = chunkedStore(kv, legacy);
    expect(await s.getItem('sb-abc-auth-token')).toBe('{"access_token":"t"}');
    expect(legacy.m.size).toBe(0);
    expect(await s.getItem('sb-abc-auth-token')).toBe('{"access_token":"t"}');
  });
  it('a missing part reads as no value', async () => {
    const kv = mem();
    const s = chunkedStore(kv);
    await s.setItem('k', 'z'.repeat(CHUNK + 1));
    kv.m.delete('k__1');
    expect(await s.getItem('k')).toBeNull();
  });
  it('keys are made safe for the secure store', async () => {
    const kv = mem();
    await chunkedStore(kv).setItem('a b:c', 'v');
    expect(kv.m.has('a_b_c__0')).toBe(true);
  });
});
