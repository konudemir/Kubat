import type { BurnProfile, Entry } from '../logic/calc';
import { burnedSoFar, DEFAULT_STEPS, hourOn, projectDay, usualSteps } from '../logic/projection';

const me: BurnProfile = { sex: 'male', age: 30, heightCm: 180, weightKg: 80 };
const gym: Entry = { key: 'w', activityId: 'weights', minutes: 60, intensity: 'moderate', workoutId: 'w' };

describe('usualSteps', () => {
  it('prefers the own number (0 included), then the activity level, then a default', () => {
    expect(usualSteps(7300, 'active')).toBe(7300);
    expect(usualSteps(0, 'active')).toBe(0);
    expect(usualSteps(null, 'sedentary')).toBeLessThan(usualSteps(null, 'active'));
    expect(usualSteps(null, null)).toBe(DEFAULT_STEPS);
  });
});

describe('projectDay', () => {
  it('gives a believable day whose parts add up', () => {
    const p = projectDay(me, 8000, [gym], 1500);
    expect(p.burn).toBeGreaterThan(2300);
    expect(p.burn).toBeLessThan(3000);
    expect(p.resting + p.steps + p.workouts).toBe(p.burn);
    expect(p.balance).toBe(1500 - p.burn);
  });
  it('grows with steps and workouts', () => {
    const rest = projectDay(me, 3000, [], 0);
    expect(rest.workouts).toBe(0);
    expect(projectDay(me, 10000, [], 0).burn).toBeGreaterThan(rest.burn);
    expect(projectDay(me, 3000, [gym], 0).burn).toBeGreaterThan(rest.burn);
  });
  it('is a surplus when more was eaten than burned', () => {
    expect(projectDay(me, 3000, [], 4000).balance).toBeGreaterThan(0);
  });
});

describe('burnedSoFar', () => {
  const p = projectDay(me, 8000, [gym], 1500);
  it('grows through the day and ends at the projection', () => {
    const hours = [0, 6, 9, 13, 18, 22, 24].map((h) => burnedSoFar(p, h).total);
    expect([...hours].sort((a, b) => a - b)).toEqual(hours);
    expect(hours[hours.length - 1]).toBe(p.burn);
  });
  it('counts finished workouts in full, no steps before waking, and parts add up', () => {
    const early = burnedSoFar(p, 6);
    expect(early.steps).toBe(0);
    expect(early.workouts).toBe(p.workouts);
    const noon = burnedSoFar(p, 12);
    expect(noon.resting + noon.steps + noon.workouts).toBe(noon.total);
  });
  it('reads past days as over and future days as not started', () => {
    const now = new Date(2026, 11, 27, 15, 30);
    expect(hourOn('2026-12-26', '2026-12-27', now)).toBe(24);
    expect(hourOn('2026-12-27', '2026-12-27', now)).toBe(15.5);
    expect(hourOn('2026-12-28', '2026-12-27', now)).toBe(0);
  });
});
