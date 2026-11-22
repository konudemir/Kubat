import { daysToAsk, flagsByDay, isBelowThreshold, isValidIntakeDay, partialDays, partialThreshold, withoutDays, type DayFlagStatus } from '../dayFlags';

describe('partialThreshold', () => {
  it('is min(1000, 50 % of maintenance)', () => {
    expect(partialThreshold(2500)).toBe(1000);
    expect(partialThreshold(1800)).toBe(900);
    expect(partialThreshold(2000)).toBe(1000);
    expect(partialThreshold(null)).toBe(1000);
    expect(partialThreshold(0)).toBe(1000);
  });
  it('below threshold means something was logged', () => {
    expect(isBelowThreshold(0, 1000)).toBe(false);
    expect(isBelowThreshold(400, 1000)).toBe(true);
    expect(isBelowThreshold(1000, 1000)).toBe(false);
  });
});

describe('daysToAsk', () => {
  const today = '2026-11-22';
  const kcal = new Map([
    ['2026-11-21', 600], // yesterday, low -> ask
    ['2026-11-20', 2300], // fine
    ['2026-11-19', 900], // low, already answered -> no
    ['2026-11-18', 0], // nothing logged -> not asked (it's "not logged")
    ['2026-11-15', 300], // 7 days ago, low -> ask
    ['2026-11-14', 300], // 8 days ago -> too old
    ['2026-11-22', 200], // today -> never
  ]);
  const flags = new Map<string, DayFlagStatus>([['2026-11-19', 'full']]);
  it('lists unanswered low days in the lookback, oldest first', () => {
    expect(daysToAsk(kcal, flags, 1000, today)).toEqual(['2026-11-15', '2026-11-21']);
  });
  it('never asks twice (any answer, including skipped)', () => {
    const answered = new Map<string, DayFlagStatus>([...flags, ['2026-11-21', 'skipped'], ['2026-11-15', 'partial']]);
    expect(daysToAsk(kcal, answered, 1000, today)).toEqual([]);
  });
  it('uses the threshold', () => {
    expect(daysToAsk(kcal, flags, 500, today)).toEqual(['2026-11-15']);
  });
});

describe('exclusion helpers', () => {
  const flags = new Map<string, DayFlagStatus>([
    ['2026-11-01', 'partial'],
    ['2026-11-02', 'full'],
    ['2026-11-03', 'skipped'],
  ]);
  it('partialDays = only "No" answers', () => {
    expect([...partialDays(flags)]).toEqual(['2026-11-01']);
  });
  it('withoutDays drops excluded days', () => {
    const m = new Map([
      ['2026-11-01', 1],
      ['2026-11-02', 2],
    ]);
    expect([...withoutDays(m, partialDays(flags)).keys()]).toEqual(['2026-11-02']);
    expect(withoutDays(m, null).size).toBe(2);
  });
  it('isValidIntakeDay', () => {
    expect(isValidIntakeDay(2000, undefined, 1000)).toBe(true);
    expect(isValidIntakeDay(0, undefined, 1000)).toBe(false);
    expect(isValidIntakeDay(undefined, undefined, 1000)).toBe(false);
    expect(isValidIntakeDay(2000, 'partial', 1000)).toBe(false);
    expect(isValidIntakeDay(2000, 'skipped', 1000)).toBe(false);
    expect(isValidIntakeDay(600, undefined, 1000)).toBe(false);
    expect(isValidIntakeDay(600, 'full', 1000)).toBe(true);
  });
  it('flagsByDay keeps the latest row per date', () => {
    const m = flagsByDay([
      { date: '2026-11-01', status: 'full', updated_at: '2026-11-02T10:00:00Z' },
      { date: '2026-11-01', status: 'partial', updated_at: '2026-11-03T10:00:00Z' },
      { date: '2026-11-02', status: 'bogus' },
    ]);
    expect(m.get('2026-11-01')).toBe('partial');
    expect(m.has('2026-11-02')).toBe(false);
  });
});
