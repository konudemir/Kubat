import { computeStreak, displayName, foodLoggedDays, greeting, initials, loggedDaySet, suggestTemplate, weekDays } from '../today';

describe('greeting', () => {
  it('maps hours to greetings', () => {
    expect(greeting(3)).toBe('Good night');
    expect(greeting(5)).toBe('Good morning');
    expect(greeting(11)).toBe('Good morning');
    expect(greeting(12)).toBe('Good afternoon');
    expect(greeting(17)).toBe('Good afternoon');
    expect(greeting(18)).toBe('Good evening');
    expect(greeting(23)).toBe('Good evening');
  });
});

describe('displayName / initials', () => {
  it('prefers the explicit name (first word)', () => {
    expect(displayName('Demir Konu', 'x@y.z')).toBe('Demir');
    expect(initials('Demir Konu')).toBe('DK');
    expect(initials('  demir ')).toBe('D');
  });
  it('falls back to the e-mail local part', () => {
    expect(displayName('', 'konu.demir@gmail.com')).toBe('Demir'); // surname.name -> name, never the surname
    expect(displayName(null, 'DEMIR_99@x.com')).toBe('Demir');
    expect(displayName(null, '123@x.com')).toBe('');
    expect(initials(null, 'demir@x.com')).toBe('D');
    expect(initials(null, null)).toBe('?');
  });
});

describe('weekDays', () => {
  it('returns Monday..Sunday of the week', () => {
    // 2026-11-20 is a Friday
    expect(weekDays('2026-11-20')).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22']);
    // Sunday belongs to the week that started the Monday before
    expect(weekDays('2026-11-22')[0]).toBe('2026-11-16');
    // across a month boundary
    expect(weekDays('2026-12-01')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  });
});

describe('computeStreak', () => {
  const set = (...d: string[]) => new Set(d);
  it('counts consecutive days ending today', () => {
    expect(computeStreak(set('2026-11-18', '2026-11-19', '2026-11-20'), '2026-11-20')).toBe(3);
  });
  it('keeps the streak alive when today has nothing yet', () => {
    expect(computeStreak(set('2026-11-18', '2026-11-19'), '2026-11-20')).toBe(2);
  });
  it('breaks on a gap', () => {
    expect(computeStreak(set('2026-11-16', '2026-11-18', '2026-11-19', '2026-11-20'), '2026-11-20')).toBe(3);
    expect(computeStreak(set('2026-11-17'), '2026-11-20')).toBe(0);
    expect(computeStreak(set(), '2026-11-20')).toBe(0);
  });
  it('works across month and year boundaries', () => {
    expect(computeStreak(set('2025-12-30', '2025-12-31', '2026-01-01'), '2026-01-01')).toBe(3);
  });
});

describe('loggedDaySet', () => {
  it('merges day strings and local days of timestamps', () => {
    const local = new Date(2026, 10, 19, 23, 30).toISOString();
    const s = loggedDaySet([{ dates: ['2026-11-18'] }, { isoTimes: [local] }]);
    expect([...s].sort()).toEqual(['2026-11-18', '2026-11-19']);
  });
});

describe('suggestTemplate', () => {
  it('suggests never-used, then least recently used, then by position', () => {
    const a = { id: 'a', last_used_at: '2026-11-19T10:00:00Z', position: 0 };
    const b = { id: 'b', last_used_at: '2026-11-15T10:00:00Z', position: 1 };
    const c = { id: 'c', last_used_at: null, position: 2 };
    expect(suggestTemplate([a, b, c])?.id).toBe('c');
    expect(suggestTemplate([a, b])?.id).toBe('b');
    expect(suggestTemplate([])).toBeNull();
    expect(suggestTemplate([{ ...c, id: 'x', position: 3 }, { ...c, id: 'y', position: 1 }])?.id).toBe('y');
  });
});

describe('pickRepeatMeal', () => {
  const { pickRepeatMeal } = jest.requireActual('../today') as typeof import('../today');
  const e = (id: string, slot: string, date: string, logged_at: string) => ({ id, slot, date, logged_at });
  const list = [
    e('a', 'breakfast', '2026-11-19', '2026-11-19T07:00:00Z'),
    e('b', 'lunch', '2026-11-20', '2026-11-20T12:00:00Z'),
    e('c', 'breakfast', '2026-11-20', '2026-11-20T07:30:00Z'),
    e('d', 'breakfast', '2026-11-21', '2026-11-21T07:10:00Z'),
  ];
  it('prefers the latest meal of the same slot from an earlier day', () => expect(pickRepeatMeal(list, 'breakfast', '2026-11-21')?.id).toBe('c'));
  it('falls back to the latest meal of any slot', () => expect(pickRepeatMeal(list, 'dinner', '2026-11-21')?.id).toBe('b'));
  it('nothing logged before → null', () => expect(pickRepeatMeal([list[3]], 'breakfast', '2026-11-21')).toBeNull());
});

describe('foodLoggedDays (what counts as a logged day)', () => {
  it('only days with food calories count', () => {
    const days = foodLoggedDays([
      { date: '2026-11-20', calories: 500 },
      { date: '2026-11-20', calories: '200' },
      { date: '2026-11-21', calories: 0 }, // empty meal -> not logged
      { date: '2026-11-22', calories: null },
    ]);
    expect([...days]).toEqual(['2026-11-20']);
  });
  it('an unlogged day breaks the streak (water / workouts alone do not count)', () => {
    const days = foodLoggedDays([
      { date: '2026-11-18', calories: 1800 },
      { date: '2026-11-20', calories: 2000 },
      { date: '2026-11-21', calories: 2100 },
    ]);
    expect(computeStreak(days, '2026-11-22')).toBe(2);
    expect(computeStreak(days, '2026-11-21')).toBe(2);
    expect(computeStreak(new Set(), '2026-11-21')).toBe(0);
  });
});
