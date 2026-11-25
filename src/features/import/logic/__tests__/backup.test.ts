import { batchesOf, IMPORT_TABLES, parseBackup } from '../backup';

const ID = '11111111-2222-3333-4444-555555555555';

describe('backup restore', () => {
  it('rejects other files', () => {
    expect(parseBackup('nope')).toBe('not-json');
    expect(parseBackup('{"a":1}')).toBe('not-kubat');
    expect(parseBackup('{"format":"kubat-export","version":2,"data":{}}')).toBe('newer-version');
  });
  it('keeps data tables, drops profile/consents, owner column and bad ids', () => {
    const r = parseBackup(
      JSON.stringify({
        format: 'kubat-export',
        version: 1,
        exported_at: 'x',
        data: { profiles: [{ id: ID }], consents: [{ id: ID }], weigh_ins: [{ id: ID, user_id: 'other', weight_kg: 80 }, { id: 'bad' }] },
      }),
    );
    expect(r).toEqual({ exportedAt: 'x', rows: { weigh_ins: [{ id: ID, weight_kg: 80 }] }, total: 1 });
    expect(IMPORT_TABLES).not.toContain('profiles');
    expect(IMPORT_TABLES).toContain('sets');
  });
  it('batches by identical columns and size', () => {
    const b = batchesOf([{ id: '1', a: 1 }, { id: '2', a: 2 }, { id: '3', b: 1 }, { id: '4', a: 3 }], 2);
    expect(b.map((x) => x.map((r) => r.id))).toEqual([['1', '2'], ['4'], ['3']]);
  });
});
