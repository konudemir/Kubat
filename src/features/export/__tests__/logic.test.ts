import { buildExport, EXPORT_FORMAT, EXPORT_TABLES, exportFileName, exportSummary, formatBytes, serializeExport } from '../logic';

const U = 'user-1';
const at = new Date('2026-11-21T10:00:00Z');

describe('buildExport', () => {
  it('includes every table, even empty ones, with counts', () => {
    const doc = buildExport({ userId: U, rows: {}, exportedAt: at, appBuild: 'b' });
    expect(doc.format).toBe(EXPORT_FORMAT);
    expect(doc.version).toBe(1);
    expect(doc.exported_at).toBe('2026-11-21T10:00:00.000Z');
    expect(Object.keys(doc.data).sort()).toEqual([...EXPORT_TABLES].sort());
    for (const t of EXPORT_TABLES) expect(doc.counts[t]).toBe(0);
  });

  it('keeps only the user’s rows and sorts by created_at', () => {
    const doc = buildExport({
      userId: U,
      rows: {
        weigh_ins: [
          { id: 'b', user_id: U, created_at: '2026-11-02', weight_kg: 81 },
          { id: 'a', user_id: U, created_at: '2026-11-01', weight_kg: 82 },
          { id: 'x', user_id: 'other', created_at: '2026-11-01', weight_kg: 60 },
        ],
      },
      exportedAt: at,
      appBuild: 'b',
    });
    expect(doc.data.weigh_ins.map((r) => r.id)).toEqual(['a', 'b']);
    expect(doc.counts.weigh_ins).toBe(2);
  });

  it('applies unsynced local writes and deletes', () => {
    const doc = buildExport({
      userId: U,
      rows: {
        water_logs: [
          { id: 'w1', user_id: U, created_at: '2026-11-01', amount_ml: 250 },
          { id: 'w2', user_id: U, created_at: '2026-11-02', amount_ml: 500 },
        ],
      },
      pending: [
        { kind: 'upsert', table: 'water_logs', rows: [{ id: 'w3', user_id: U, created_at: '2026-11-03', amount_ml: 750 }], userId: U },
        { kind: 'upsert', table: 'water_logs', rows: [{ id: 'w1', user_id: U, created_at: '2026-11-01', amount_ml: 300 }], userId: U },
        { kind: 'delete', table: 'water_logs', ids: ['w2'], userId: U },
        // another account's leftover op is ignored
        { kind: 'upsert', table: 'water_logs', rows: [{ id: 'z', user_id: 'other', created_at: '2026-11-04', amount_ml: 1 }], userId: 'other' },
      ],
      exportedAt: at,
      appBuild: 'b',
    });
    expect(doc.data.water_logs.map((r) => [r.id, r.amount_ml])).toEqual([
      ['w1', 300],
      ['w3', 750],
    ]);
  });

  it('serializes to JSON that round-trips', () => {
    const doc = buildExport({ userId: U, rows: { foods: [{ id: 'f', user_id: U, name: 'Oats' }] }, exportedAt: at, appBuild: '2026-11-21.4' });
    const back = JSON.parse(serializeExport(doc));
    expect(back.app_build).toBe('2026-11-21.4');
    expect(back.data.foods[0].name).toBe('Oats');
  });
});

describe('export helpers', () => {
  it('names the file by local date', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 59))).toBe('kubat-export-2026-01-05.json');
  });

  it('summarises counts', () => {
    const doc = buildExport({
      userId: U,
      rows: { workouts: [{ id: '1', user_id: U }], sets: [{ id: 's1', user_id: U }, { id: 's2', user_id: U }] },
      exportedAt: at,
      appBuild: 'b',
    });
    expect(exportSummary(doc.counts)).toBe('1 workout · 2 sets');
    expect(exportSummary(buildExport({ userId: U, rows: {}, exportedAt: at, appBuild: 'b' }).counts)).toMatch(/No logs yet/);
  });

  it('formats sizes', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});
