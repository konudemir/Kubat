import { atTime, buildMarkers, dietStatus, localDayOf, monthBounds, monthSummary, shiftMonth, workoutsOnDay } from '../calendar';

const local = (y: number, m: number, d: number, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi).toISOString();

describe('dietStatus', () => {
  it('is green within ±10 % and amber outside', () => {
    expect(dietStatus(2000, 2000)).toBe('on');
    expect(dietStatus(2200, 2000)).toBe('on');
    expect(dietStatus(1800, 2000)).toBe('on');
    expect(dietStatus(2201, 2000)).toBe('off');
    expect(dietStatus(1500, 2000)).toBe('off');
    expect(dietStatus(0, 2000)).toBeNull();
  });
});

describe('local day / midnight edges', () => {
  it('puts a 23:59 workout on that evening and 00:01 on the next day', () => {
    expect(localDayOf(local(2026, 11, 19, 23, 59))).toBe('2026-11-19');
    expect(localDayOf(local(2026, 11, 20, 0, 1))).toBe('2026-11-20');
  });
  it('handles new year', () => {
    expect(localDayOf(local(2025, 12, 31, 23, 30))).toBe('2025-12-31');
  });
  it('builds local dates from day + time', () => {
    const d = atTime('2026-11-18', '18:30');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 10, 18, 18, 30]);
  });
});

describe('buildMarkers', () => {
  it('combines workouts, diet status and body logs per day', () => {
    const m = buildMarkers({
      workouts: [{ started_at: local(2026, 11, 18, 23, 30) }],
      kcalByDay: new Map([
        ['2026-11-18', 2050],
        ['2026-11-19', 3000],
        ['2026-11-20', 0],
      ]),
      weighInDays: ['2026-11-19'],
      measurementDays: ['2026-11-21'],
      calorieTarget: 2000,
    });
    expect(m.get('2026-11-18')).toEqual({ workout: true, diet: 'on', body: false });
    expect(m.get('2026-11-19')).toEqual({ workout: false, diet: 'off', body: true });
    expect(m.has('2026-11-20')).toBe(false);
    expect(m.get('2026-11-21')?.body).toBe(true);
  });
});

describe('monthSummary', () => {
  it('counts only the month', () => {
    const [s, e] = monthBounds(2026, 10);
    expect([s, e]).toEqual(['2026-11-01', '2026-11-30']);
    const r = monthSummary(
      {
        workouts: [{ started_at: local(2026, 11, 1, 0, 5) }, { started_at: local(2026, 10, 31, 23, 50) }, { started_at: local(2026, 11, 30, 23, 55) }],
        kcalByDay: new Map([
          ['2026-11-02', 2000],
          ['2026-11-03', 2600],
          ['2026-12-01', 2000],
        ]),
        weighInDays: [],
        measurementDays: [],
        calorieTarget: 2000,
        weights: [
          { date: '2026-10-30', weight_kg: 90 },
          { date: '2026-11-02', weight_kg: 80 },
          { date: '2026-11-28', weight_kg: 78.6 },
        ],
      },
      s,
      e,
    );
    expect(r).toEqual({ workouts: 2, daysOnTarget: 1, loggedDays: 2, weightChangeKg: -1.4 });
  });
  it('skips partial days (answered "not a full day")', () => {
    const input = {
      workouts: [],
      kcalByDay: new Map([
        ['2026-11-02', 2000],
        ['2026-11-03', 600],
      ]),
      weighInDays: [],
      measurementDays: [],
      calorieTarget: 2000,
      partialDays: new Set(['2026-11-03']),
      weights: [],
    };
    expect(monthSummary(input, '2026-11-01', '2026-11-30')).toMatchObject({ daysOnTarget: 1, loggedDays: 1 });
    expect(buildMarkers(input).get('2026-11-03')?.diet).toBe('partial');
  });
  it('February in a leap year', () => {
    expect(monthBounds(2028, 1)).toEqual(['2028-02-01', '2028-02-29']);
  });
});

describe('helpers', () => {
  it('filters workouts by local day, earliest first', () => {
    const list = [{ id: 'b', started_at: local(2026, 11, 18, 19) }, { id: 'a', started_at: local(2026, 11, 18, 7) }, { id: 'c', started_at: local(2026, 11, 19, 7) }];
    expect(workoutsOnDay(list, '2026-11-18').map((w) => w.id)).toEqual(['a', 'b']);
  });
  it('shifts months across years', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ y: 2027, m: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ y: 2025, m: 11 });
  });
});
