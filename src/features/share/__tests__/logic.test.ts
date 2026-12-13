import type { Recap } from '@/features/recap/logic';
import { MAX_STATS, parseStats, periodLabel, sharePeriod, shiftEnd, statTiles, statValue, STAT_KEYS, toggleStat, DEFAULT_STATS } from '../logic';

const recap: Recap = {
  workouts: 4,
  trainingSec: 4 * 3600 + 30 * 60,
  volumeKg: 12345,
  workingSets: 60,
  prs: 2,
  topExercise: { id: 'Barbell_Squat', sets: 15 },
  trainingDays: 4,
  loggedDays: 6,
  avgKcal: 2234,
  avgProtein: 150,
  daysOnTarget: 5,
  avgWaterMl: 2500,
  weightStart: 80,
  weightEnd: 79.2,
  weightChange: -0.8,
};
const ctx = { recap, streak: 9, units: { weight: 'kg' as const, water: 'ml' as const }, exerciseName: () => 'Squat' };

describe('share card', () => {
  it('periods', () => {
    expect(sharePeriod('week', '2026-12-13')).toEqual({ start: '2026-12-07', end: '2026-12-13' });
    expect(sharePeriod('year', '2026-12-13').start).toBe('2025-12-14');
    expect(sharePeriod('day', '2026-12-13')).toEqual({ start: '2026-12-13', end: '2026-12-13' });
    expect(shiftEnd('week', '2026-12-13', -1)).toBe('2026-12-06');
    expect(periodLabel('week', { start: '2026-12-07', end: '2026-12-13' })).toBe('My week · 7 Dec – 13 Dec');
  });
  it('formats values', () => {
    expect(statValue('volume', ctx)).toBe('12,345 kg');
    expect(statValue('weightChange', ctx)).toBe('−0.8 kg');
    expect(statValue('topExercise', ctx)).toBe('Squat');
    expect(statValue('onTarget', ctx)).toBe('5/6');
    expect(statValue('streak', ctx)).toBe('9 days');
    expect(statValue('avgKcal', { ...ctx, recap: { ...recap, loggedDays: 0 } })).toBe('–');
    expect(statTiles(['workouts'], ctx)).toEqual([{ key: 'workouts', label: 'Workouts', value: '4', tone: 'workouts' }]);
    for (const k of STAT_KEYS) expect(statValue(k, ctx).length).toBeGreaterThan(0);
  });
  it('toggles and parses stats', () => {
    expect(toggleStat(['avgKcal'], 'workouts')).toEqual(['workouts', 'avgKcal']);
    expect(toggleStat(['avgKcal', 'workouts'], 'workouts')).toEqual(['avgKcal']);
    const full = STAT_KEYS.slice(0, MAX_STATS);
    expect(toggleStat(full, STAT_KEYS[MAX_STATS])).toEqual(full);
    expect(parseStats('prs,nope,workouts')).toEqual(['workouts', 'prs']);
    expect(parseStats(undefined)).toEqual(DEFAULT_STATS);
  });
});
