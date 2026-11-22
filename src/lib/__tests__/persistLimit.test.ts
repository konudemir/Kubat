import { serializeWithLimit, shouldPersistQuery } from '../persistLimit';

describe('persisted cache limits', () => {
  it('skips failed and long-range queries', () => {
    expect(shouldPersistQuery(['workouts', 'all'], 'success')).toBe(true);
    expect(shouldPersistQuery(['workouts', 'all'], 'error')).toBe(false);
    expect(shouldPersistQuery(['meal_entry_items', 'range', '2026-11-01', '2026-11-22'], 'success')).toBe(true);
    expect(shouldPersistQuery(['meal_entry_items', 'range', '2000-01-01', '2026-11-22'], 'success')).toBe(false);
  });
  it('drops the largest queries until it fits', () => {
    const q = (name: string, n: number) => ({ queryKey: [name], state: { data: 'x'.repeat(n) } });
    const client = { timestamp: 1, buster: 'v1', clientState: { mutations: [], queries: [q('small', 10), q('big', 5000), q('mid', 1000)] } };
    const out = JSON.parse(serializeWithLimit(client, 2000));
    expect(out.clientState.queries.map((x: { queryKey: string[] }) => x.queryKey[0])).toEqual(['small', 'mid']);
    expect(JSON.parse(serializeWithLimit(client, 100000)).clientState.queries).toHaveLength(3);
  });
});
