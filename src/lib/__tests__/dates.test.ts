import { addDays, dayRange, daysBetween, formatDayLabel, formatDuration, formatDurationShort, fromDay, monthGrid, msUntilMidnight, startOfWeek, toDay } from '../dates';

describe('day strings', () => {
  it('toDay / fromDay round-trip in local time', () => {
    expect(toDay(fromDay('2026-11-20'))).toBe('2026-11-20');
  });
  it('addDays across month/year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('startOfWeek is Monday', () => {
    expect(startOfWeek('2026-11-20')).toBe('2026-11-16'); // Fri -> Mon
    expect(startOfWeek('2026-11-16')).toBe('2026-11-16');
    expect(startOfWeek('2026-11-22')).toBe('2026-11-16'); // Sun
  });
  it('daysBetween and dayRange', () => {
    expect(daysBetween('2026-11-01', '2026-11-08')).toBe(7);
    expect(dayRange('2026-11-01', '2026-11-03')).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
  });
  it('labels', () => {
    expect(formatDayLabel('2026-11-20', '2026-11-20')).toBe('Today');
    expect(formatDayLabel('2026-11-19', '2026-11-20')).toBe('Yesterday');
    expect(formatDayLabel('2026-11-21', '2026-11-20')).toBe('Tomorrow');
    expect(formatDayLabel('2026-11-16', '2026-11-20')).toBe('Mon 16 Nov');
  });
});

describe('durations', () => {
  it('formatDuration', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3723)).toBe('1:02:03');
    expect(formatDuration(-5)).toBe('0:00');
  });
  it('formatDurationShort', () => {
    expect(formatDurationShort(42 * 60)).toBe('42m');
    expect(formatDurationShort(65 * 60)).toBe('1h 05m');
  });
});

describe('monthGrid', () => {
  it('November 2026 starts on Sunday -> 6 leading blanks (Monday first)', () => {
    const g = monthGrid(2026, 10);
    expect(g[0].slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(g[0][6]).toBe('2026-11-01');
    expect(g.flat().filter(Boolean)).toHaveLength(30);
    g.forEach((w) => expect(w).toHaveLength(7));
  });
});

describe('msUntilMidnight', () => {
  it('counts to just after the next local midnight', () => {
    expect(msUntilMidnight(new Date(2026, 10, 20, 23, 59, 0))).toBe(61_000);
    expect(msUntilMidnight(new Date(2026, 11, 31, 12, 0, 0))).toBe(12 * 3600_000 + 1000);
  });
});
