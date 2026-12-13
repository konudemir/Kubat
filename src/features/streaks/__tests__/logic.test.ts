import { alcoholFreeDays, bestRun, currentRun, daysReaching, weeklyStreak } from '../logic';

const set = (...d: string[]) => new Set(d);

describe('streaks', () => {
  it('counts the current run, alive before today is done', () => {
    expect(currentRun(set('2026-12-11', '2026-12-12', '2026-12-13'), '2026-12-13')).toBe(3);
    expect(currentRun(set('2026-12-11', '2026-12-12'), '2026-12-13')).toBe(2);
    expect(currentRun(set('2026-12-11'), '2026-12-13')).toBe(0);
  });
  it('finds the best run', () => {
    expect(bestRun(set('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-11'))).toBe(3);
    expect(bestRun(set())).toBe(0);
  });
  it('sums daily totals against a goal', () => {
    expect([...daysReaching([{ date: 'a', value: 1000 }, { date: 'a', value: 1000 }, { date: 'b', value: 500 }], 2000)]).toEqual(['a']);
    expect(daysReaching([{ date: 'a', value: 1 }], 0).size).toBe(0);
  });
  it('counts weeks that reached the workout goal', () => {
    // weeks starting Mon 2026-11-23, 11-30, 12-07; ref Sun 2026-12-13 (week of 12-07)
    const days = ['2026-11-23', '2026-11-25', '2026-11-30', '2026-12-02', '2026-12-08'];
    const s = weeklyStreak(days, 2, '2026-12-13');
    expect(s.current).toBe(2); // this week (1 so far) not reached yet: counts back from last week
    expect(s.best).toBe(2);
    expect(s.doneToday).toBe(false);
    expect(weeklyStreak([...days, '2026-12-10'], 2, '2026-12-13').current).toBe(3);
  });
  it('alcohol-free days since tracking began', () => {
    const free = alcoholFreeDays(set('2026-12-11'), '2026-12-10', '2026-12-13');
    expect([...free]).toEqual(['2026-12-10', '2026-12-12', '2026-12-13']);
    expect(currentRun(free, '2026-12-13')).toBe(2);
  });
});
