import { hasAnyValue, mergeForDate, seriesFor, summarize } from '../measurements';

const rows = [
  { date: '2026-11-01', waist_cm: 84, chest_cm: 100, body_fat_pct: null },
  { date: '2026-11-08', waist_cm: '83.2', chest_cm: null },
  { date: '2026-11-15', waist_cm: 82.5, body_fat_pct: 18 },
];

describe('seriesFor / summarize', () => {
  it('builds a chronological series skipping empty values', () => {
    expect(seriesFor(rows, 'waist_cm')).toEqual([
      { date: '2026-11-01', value: 84 },
      { date: '2026-11-08', value: 83.2 },
      { date: '2026-11-15', value: 82.5 },
    ]);
    expect(seriesFor(rows, 'chest_cm')).toEqual([{ date: '2026-11-01', value: 100 }]);
  });
  it('keeps the latest row per date', () => {
    const r = [
      { date: '2026-11-01', waist_cm: 84, created_at: '2026-11-01T08:00:00Z' },
      { date: '2026-11-01', waist_cm: 83, created_at: '2026-11-01T09:00:00Z' },
    ];
    expect(seriesFor(r, 'waist_cm')).toEqual([{ date: '2026-11-01', value: 83 }]);
  });
  it('summarizes latest + change since previous entry', () => {
    expect(summarize(rows, 'waist_cm')).toMatchObject({ latest: 82.5, latestDate: '2026-11-15', change: -0.7 });
    expect(summarize(rows, 'chest_cm')).toMatchObject({ latest: 100, change: null });
    expect(summarize(rows, 'neck_cm')).toBeNull();
  });
});

describe('mergeForDate', () => {
  it('keeps existing values unless overwritten or cleared', () => {
    const merged = mergeForDate({ date: '2026-11-15', waist_cm: 82.5, chest_cm: 99 }, { waist_cm: 82.04, chest_cm: null, hips_cm: 95 });
    expect(merged).toEqual({ waist_cm: 82, chest_cm: null, hips_cm: 95, arms_cm: null, thighs_cm: null, neck_cm: null, body_fat_pct: null });
  });
  it('works without an existing row', () => {
    expect(mergeForDate(undefined, { body_fat_pct: 17.5 }).body_fat_pct).toBe(17.5);
    expect(hasAnyValue(mergeForDate(undefined, {}))).toBe(false);
    expect(hasAnyValue({ neck_cm: 38 })).toBe(true);
  });
});
