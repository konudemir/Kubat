import { fromDay } from '@/lib/dates';
import { dayWindow, measuredSteps } from '../logic';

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

describe('measuredSteps', () => {
  it('keeps a real count, and zero only today', () => {
    expect(measuredSteps(6240, true)).toBe(6240);
    expect(measuredSteps(6240, false)).toBe(6240);
    expect(measuredSteps(0, true)).toBe(0);
    expect(measuredSteps(0, false)).toBeNull();
  });
  it('is null when nothing usable was read', () => {
    expect(measuredSteps(undefined, true)).toBeNull();
    expect(measuredSteps(NaN, true)).toBeNull();
    expect(measuredSteps(-5, true)).toBeNull();
  });
});
