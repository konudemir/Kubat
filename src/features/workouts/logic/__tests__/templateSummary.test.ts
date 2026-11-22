import { estimateMinutes, latestIso, relativeDays, templateSummary } from '../templateSummary';

const sets = (n: number) => Array.from({ length: n }, () => ({ reps: 8, weight_kg: null }));

describe('estimateMinutes', () => {
  it('is 0 without sets', () => {
    expect(estimateMinutes([], 120)).toBe(0);
    expect(estimateMinutes([{ sets: [], rest_seconds: null }], 120)).toBe(0);
  });
  it('adds work + rest per set, minus the last rest, rounded to 5', () => {
    // 6 exercises × 3 sets × (45 + 120) s = 2970 s, minus 120 = 2850 s = 47.5 min -> 50
    const rows = Array.from({ length: 6 }, () => ({ sets: sets(3), rest_seconds: null }));
    expect(estimateMinutes(rows, 120)).toBe(50);
  });
  it('uses per-exercise rest when set', () => {
    const rows = [{ sets: sets(4), rest_seconds: 180 }, { sets: sets(3), rest_seconds: 60 }];
    // 4*(225) + 3*(105) = 1215 - 60 = 1155 s = 19.25 min -> 20
    expect(estimateMinutes(rows, 120)).toBe(20);
  });
  it('is at least 5 minutes', () => {
    expect(estimateMinutes([{ sets: sets(1), rest_seconds: 0 }], 0)).toBe(5);
  });
});

describe('relativeDays', () => {
  const now = new Date(2026, 10, 22, 12);
  it('labels recent days', () => {
    expect(relativeDays(new Date(2026, 10, 22, 8).toISOString(), now)).toBe('today');
    expect(relativeDays(new Date(2026, 10, 21, 23).toISOString(), now)).toBe('yesterday');
    expect(relativeDays(new Date(2026, 10, 19, 9).toISOString(), now)).toBe('3 days ago');
    expect(relativeDays(new Date(2026, 10, 1, 9).toISOString(), now)).toBe('3 weeks ago');
    expect(relativeDays(new Date(2026, 6, 1, 9).toISOString(), now)).toBe('4 months ago');
  });
});

describe('templateSummary', () => {
  const now = new Date(2026, 10, 22, 12);
  it('builds the card line', () => {
    const rows = Array.from({ length: 6 }, () => ({ sets: sets(3), rest_seconds: null }));
    expect(templateSummary(rows, 120, new Date(2026, 10, 19, 9).toISOString(), now)).toBe('6 exercises · ~50 min · last done 3 days ago');
    expect(templateSummary([], 120, null, now)).toBe('0 exercises · not done yet');
  });
  it('latestIso picks the newest', () => {
    expect(latestIso(null, '2026-11-01T10:00:00Z', '2026-11-03T10:00:00Z', undefined)).toBe('2026-11-03T10:00:00Z');
    expect(latestIso(null)).toBeNull();
  });
});
