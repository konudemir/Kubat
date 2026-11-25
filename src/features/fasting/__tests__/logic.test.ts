import { activeFast, fastStats, fastStatus, finishedFasts, formatElapsed } from '../logic';

const H = 3600 * 1000;
const t0 = Date.UTC(2026, 10, 25, 20, 0, 0);
const iso = (ms: number) => new Date(ms).toISOString();

describe('fasting', () => {
  it('status while fasting', () => {
    const s = fastStatus({ started_at: iso(t0), ended_at: null, target_hours: 16 }, t0 + 8 * H);
    expect(s).toMatchObject({ elapsedSec: 8 * 3600, targetSec: 16 * 3600, progress: 0.5, reached: false, goalAt: t0 + 16 * H });
  });
  it('a finished fast uses its end', () => {
    const s = fastStatus({ started_at: iso(t0), ended_at: iso(t0 + 17 * H), target_hours: '16' }, t0 + 40 * H);
    expect(s.elapsedSec).toBe(17 * 3600);
    expect(s.reached).toBe(true);
  });
  it('active and finished', () => {
    const list = [
      { started_at: iso(t0), ended_at: iso(t0 + 14 * H), target_hours: 16 },
      { started_at: iso(t0 + 24 * H), ended_at: iso(t0 + 41 * H), target_hours: 16 },
      { started_at: iso(t0 + 48 * H), ended_at: null, target_hours: 18 },
    ];
    expect(activeFast(list)?.target_hours).toBe(18);
    expect(finishedFasts(list).map((f) => f.ended_at)).toEqual([iso(t0 + 41 * H), iso(t0 + 14 * H)]);
    expect(fastStats(list)).toEqual({ count: 2, avgHours: 15.5, reached: 1 });
    expect(fastStats([])).toEqual({ count: 0, avgHours: 0, reached: 0 });
  });
  it('formats elapsed time', () => {
    expect(formatElapsed(16 * 3600 + 5 * 60 + 9)).toBe('16:05:09');
    expect(formatElapsed(-5)).toBe('0:00:00');
  });
});
