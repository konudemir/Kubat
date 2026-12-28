import type { BurnProfile, Entry } from '../logic/calc';
import { DEFAULT_STEPS, projectDay, usualSteps } from '../logic/projection';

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
