import { fromDay } from '@/lib/dates';
import { dayWindow, measuredSteps, stepsFixFor, stepsFromRecords } from '../logic';

const at = (day: string, h: number) => {
  const d = fromDay(day);
  d.setHours(h, 0, 0, 0);
  return d;
};

describe('dayWindow', () => {
  it('ends now for the running day and at midnight for a finished one', () => {
    const now = at('2026-12-30', 15);
    expect(dayWindow('2026-12-30', now)).toEqual({ startTime: at('2026-12-30', 0).toISOString(), endTime: now.toISOString() });
    expect(dayWindow('2026-12-29', now)).toEqual({ startTime: at('2026-12-29', 0).toISOString(), endTime: at('2026-12-30', 0).toISOString() });
  });
  it('is empty for a future day and at midnight exactly', () => {
    expect(dayWindow('2026-12-31', at('2026-12-30', 15))).toBeNull();
    expect(dayWindow('2026-12-30', at('2026-12-30', 0))).toBeNull();
  });
});

describe('stepsFromRecords', () => {
  const window = { startTime: at('2026-12-30', 0).toISOString(), endTime: at('2026-12-30', 12).toISOString() };
  const rec = (h1: number, h2: number, count: number, origin = 'phone') => ({ startTime: at('2026-12-30', h1).toISOString(), endTime: at('2026-12-30', h2).toISOString(), count, origin });
  it('adds one app up and never adds two apps together', () => {
    expect(stepsFromRecords([rec(8, 9, 1000), rec(9, 10, 500), rec(8, 10, 1400, 'watch')], window)).toBe(1500);
  });
  it('counts only the part inside the window', () => {
    expect(stepsFromRecords([rec(11, 13, 1000)], window)).toBe(500);
    expect(stepsFromRecords([rec(13, 14, 1000)], window)).toBeNull();
  });
  it('is null without records', () => {
    expect(stepsFromRecords([], window)).toBeNull();
  });
});

describe('measuredSteps', () => {
  it('uses a real count and falls back when there is none', () => {
    expect(measuredSteps(6240)).toBe(6240);
    for (const n of [0, null, undefined, NaN, -5]) expect(measuredSteps(n)).toBeNull();
  });
});

describe('stepsFixFor', () => {
  it('matches the typed total and keeps growing, on that day only', () => {
    const fix = stepsFixFor('2026-12-30', 8200, 700);
    expect(measuredSteps(700, '2026-12-30', fix)).toBe(8200);
    expect(measuredSteps(1000, '2026-12-30', fix)).toBe(8500);
    expect(measuredSteps(1000, '2026-12-31', fix)).toBe(1000);
  });
  it('works without any count and can correct downwards', () => {
    expect(measuredSteps(null, 'd', stepsFixFor('d', 5000, null))).toBe(5000);
    expect(measuredSteps(900, 'd', stepsFixFor('d', 600, 900))).toBe(600);
  });
});
