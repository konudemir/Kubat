import { applyOps } from '../queue/overlay';
import { isNetworkErrorLike } from '../queue/errors';

type R = { id: string; date: string; v: number };
const rows: R[] = [
  { id: 'a', date: '2026-11-20', v: 1 },
  { id: 'b', date: '2026-11-20', v: 2 },
];
const today = (r: R) => r.date === '2026-11-20';

describe('applyOps (offline overlay)', () => {
  it('adds pending upserts that match', () => {
    const out = applyOps(rows, [{ kind: 'upsert', table: 'water_logs', rows: [{ id: 'c', date: '2026-11-20', v: 3 }] }], 'water_logs', today);
    expect(out.map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });
  it('ignores other tables', () => {
    const out = applyOps(rows, [{ kind: 'delete', table: 'foods', ids: ['a'] }], 'water_logs', today);
    expect(out).toHaveLength(2);
  });
  it('updates existing rows', () => {
    const out = applyOps(rows, [{ kind: 'upsert', table: 'water_logs', rows: [{ id: 'a', date: '2026-11-20', v: 9 }] }], 'water_logs', today);
    expect(out.find((r) => r.id === 'a')?.v).toBe(9);
  });
  it('removes rows that no longer match (moved to another day)', () => {
    const out = applyOps(rows, [{ kind: 'upsert', table: 'water_logs', rows: [{ id: 'a', date: '2026-11-21', v: 1 }] }], 'water_logs', today);
    expect(out.map((r) => r.id)).toEqual(['b']);
  });
  it('applies deletes', () => {
    const out = applyOps(rows, [{ kind: 'delete', table: 'water_logs', ids: ['b'] }], 'water_logs', today);
    expect(out.map((r) => r.id)).toEqual(['a']);
  });
  it('applies ops in order and is idempotent', () => {
    const ops = [
      { kind: 'upsert' as const, table: 'water_logs' as const, rows: [{ id: 'c', date: '2026-11-20', v: 3 }] },
      { kind: 'delete' as const, table: 'water_logs' as const, ids: ['c'] },
    ];
    const once = applyOps(rows, ops, 'water_logs', today);
    expect(applyOps(once, ops, 'water_logs', today)).toEqual(once);
    expect(once.map((r) => r.id)).toEqual(['a', 'b']);
  });
  it('sorts when asked', () => {
    const out = applyOps(rows, [], 'water_logs', today, (x, y) => y.v - x.v);
    expect(out.map((r) => r.id)).toEqual(['b', 'a']);
  });
});

describe('isNetworkErrorLike', () => {
  it('detects fetch failures', () => {
    expect(isNetworkErrorLike({ message: 'TypeError: Network request failed' })).toBe(true);
    expect(isNetworkErrorLike({ message: 'Aborted' })).toBe(true);
  });
  it('does not treat Postgres errors as network', () => {
    expect(isNetworkErrorLike({ message: 'new row violates row-level security policy', code: '42501' })).toBe(false);
    expect(isNetworkErrorLike({ message: 'fetch something', code: 'PGRST116' })).toBe(false);
    expect(isNetworkErrorLike(null)).toBe(false);
  });
});
