import { ACTIVITIES, CUSTOM_ACTIVITY, INTENSITIES, findActivity, searchActivities } from '../logic/catalog';
import {
  bmrFor,
  clampProfile,
  entryBurn,
  keytelKcalPerMin,
  metFromSpeed,
  paceFromSpeed,
  paceSecondsPer,
  speedFromPace,
  stepsBurn,
  stepsInEntry,
  summarize,
  workoutIntensity,
  type BurnProfile,
  type Entry,
} from '../logic/calc';

const me: BurnProfile = { sex: 'male', age: 30, heightCm: 180, weightKg: 80 };
const e = (x: Partial<Entry>): Entry => ({ key: 'k', activityId: 'running', minutes: 30, intensity: 'moderate', ...x });

describe('catalog', () => {
  it('has unique ids, sane METs ordered light ≤ moderate ≤ vigorous', () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
    for (const a of [...ACTIVITIES, CUSTOM_ACTIVITY]) {
      for (const i of INTENSITIES) expect(a.met[i]).toBeGreaterThan(1);
      expect(a.met.light).toBeLessThanOrEqual(a.met.moderate);
      expect(a.met.moderate).toBeLessThanOrEqual(a.met.vigorous);
      if (a.stepsCounted) expect(a.typicalKmh).toBeDefined();
    }
    expect(ACTIVITIES.length).toBeGreaterThanOrEqual(40);
  });

  it('search matches English, the local name and extra words; filters by category', () => {
    const local = (a: { name: string }) => (a.name === 'Running' ? 'Koşu' : a.name);
    expect(searchActivities('jog', local).map((a) => a.id)).toContain('running');
    expect(searchActivities('kosu', local).map((a) => a.id)).toEqual(['running']);
    expect(searchActivities('ping pong', local).map((a) => a.id)).toEqual(['table-tennis']);
    expect(searchActivities('', local, 'sports').every((a) => a.category === 'sports')).toBe(true);
    expect(searchActivities('zzzz', local)).toEqual([]);
    expect(findActivity('custom')).toBe(CUSTOM_ACTIVITY);
  });
});

describe('calc', () => {
  it('BMR uses Mifflin-St Jeor', () => {
    expect(Math.round(bmrFor(me))).toBe(1780);
  });

  it('MET from speed: ACSM walk/run, cycling bands, fast walk counts as running', () => {
    expect(metFromSpeed('walk', 4.8)).toBeCloseTo(3.29, 1);
    expect(metFromSpeed('run', 10)).toBeCloseTo(10.5, 1);
    expect(metFromSpeed('walk', 9)).toBeCloseTo(metFromSpeed('run', 9));
    expect(metFromSpeed('cycle', 12)).toBe(4);
    expect(metFromSpeed('cycle', 24)).toBe(10);
    expect(metFromSpeed('cycle', 40)).toBe(15.8);
  });

  it('activity: net = (MET − 1) × 1.05 × kg × h, gross adds personal resting burn', () => {
    const b = entryBurn(me, e({}));
    expect(b.net).toBeCloseTo((9.8 - 1) * 1.05 * 80 * 0.5);
    expect(b.gross - b.net).toBeCloseTo((bmrFor(me) / 1440) * 30);
    expect(b.method).toBe('met');
  });

  it('distance turns into speed-based effort', () => {
    const b = entryBurn(me, e({ distanceM: 5000 }));
    expect(b.method).toBe('speed');
    expect(b.speedKmh).toBeCloseTo(10);
    expect(b.met).toBeCloseTo(10.5, 1);
  });

  it('heart rate uses Keytel and is ignored outside 90–200 bpm', () => {
    const b = entryBurn(me, e({ heartRate: 150 }));
    expect(b.method).toBe('hr');
    expect(b.gross).toBeCloseTo(keytelKcalPerMin(me, 150) * 30);
    expect(entryBurn(me, e({ heartRate: 60 })).method).toBe('met');
    // women burn less at the same heart rate in the formula
    expect(keytelKcalPerMin({ ...me, sex: 'female' }, 150)).toBeLessThan(keytelKcalPerMin(me, 150));
  });

  it('heavier people burn more for the same activity', () => {
    expect(entryBurn({ ...me, weightKg: 100 }, e({})).net).toBeGreaterThan(entryBurn(me, e({})).net);
  });

  it('steps: distance from stride, walking cost; nothing for 0 steps', () => {
    const s = stepsBurn(me, 10000, 'normal');
    expect(s.distanceM).toBeCloseTo(7470);
    expect(s.minutes).toBeCloseTo(93.4, 0);
    expect(s.net).toBeGreaterThan(250);
    expect(s.net).toBeLessThan(350);
    expect(stepsBurn(me, 0, 'brisk').net).toBe(0);
  });

  it('walks and runs are not counted twice with the step count', () => {
    const walk = e({ activityId: 'walking', minutes: 60, intensity: 'moderate' });
    const inWalk = stepsInEntry(me, walk);
    expect(inWalk).toBeGreaterThan(5000);
    expect(stepsInEntry(me, e({ activityId: 'weights' }))).toBe(0);
    const s = summarize(me, 8000, 'normal', [walk]);
    expect(s.stepsCounted).toBe(8000 - inWalk);
    expect(s.stepsOverlap).toBe(inWalk);
    expect(summarize(me, 1000, 'normal', [walk]).stepsCounted).toBe(0);
  });

  it('summary splits workouts from other activities and adds resting + digestion for the day', () => {
    const s = summarize(me, 0, 'normal', [e({ workoutId: 'w1', activityId: 'weights' }), e({ activityId: 'yoga' })]);
    expect(s.workouts).toBeCloseTo(entryBurn(me, e({ activityId: 'weights' })).net);
    expect(s.activities).toBeCloseTo(entryBurn(me, e({ activityId: 'yoga' })).net);
    expect(s.active).toBeCloseTo(s.workouts + s.activities);
    expect(s.low).toBeLessThan(s.active);
    expect(s.high).toBeGreaterThan(s.active);
    expect(s.day).toBeCloseTo((s.bmr + s.active) / 0.9);
  });

  it('workout intensity from sets per minute', () => {
    expect(workoutIntensity(10, 60 * 60)).toBe('light');
    expect(workoutIntensity(18, 60 * 60)).toBe('moderate');
    expect(workoutIntensity(30, 60 * 60)).toBe('vigorous');
    expect(workoutIntensity(5, 0)).toBe('moderate');
  });

  it('pace and profile clamping', () => {
    expect(paceSecondsPer(5000, 25)).toBe(300);
    expect(paceSecondsPer(0, 25)).toBeNull();
    expect(clampProfile({ sex: 'female', age: 0, heightCm: 500, weightKg: NaN })).toEqual({ sex: 'female', age: 30, heightCm: 230, weightKg: 75 });
  });

  it('pace ↔ speed (per km and per mile)', () => {
    expect(speedFromPace(360)).toBeCloseTo(10);
    expect(speedFromPace(600, 1609.344)).toBeCloseTo(9.656, 2);
    expect(paceFromSpeed(12)).toBeCloseTo(300);
    expect(speedFromPace(0)).toBeNull();
  });

  it('a typed pace sets the effort like a distance does; nonsense speeds are ignored', () => {
    const byPace = entryBurn(me, e({ speedKmh: 10 }));
    expect(byPace.method).toBe('speed');
    expect(byPace.net).toBeCloseTo(entryBurn(me, e({ distanceM: 5000 })).net);
    // distance wins over a typed pace
    expect(entryBurn(me, e({ speedKmh: 6, distanceM: 5000 })).speedKmh).toBeCloseTo(10);
    expect(entryBurn(me, e({ speedKmh: 90 })).method).toBe('met');
    // not for activities without speed (yoga)
    expect(entryBurn(me, e({ activityId: 'yoga', speedKmh: 10 })).method).toBe('met');
    // steps on the counter follow the typed pace
    expect(stepsInEntry(me, e({ activityId: 'walking', minutes: 60, speedKmh: 6 }))).toBeGreaterThan(stepsInEntry(me, e({ activityId: 'walking', minutes: 60, speedKmh: 4 })));
  });

  it('calories from a watch win: active as is, total minus resting; formula kept for comparison', () => {
    const active = entryBurn(me, e({ deviceKcal: 300, deviceKcalKind: 'active' }));
    expect(active.method).toBe('device');
    expect(active.net).toBe(300);
    expect(active.formulaNet).toBeCloseTo(entryBurn(me, e({})).net);
    const total = entryBurn(me, e({ deviceKcal: 300, deviceKcalKind: 'total' }));
    expect(total.net).toBeCloseTo(300 - (bmrFor(me) / 1440) * 30);
    expect(total.gross).toBeCloseTo(300);
    // 5000 kcal in 30 min is a typo
    expect(entryBurn(me, e({ deviceKcal: 5000 })).method).toBe('met');
  });

  it('watch calories are not given a ± range', () => {
    const s = summarize(me, 0, 'normal', [e({ deviceKcal: 300 }), e({ activityId: 'yoga' })]);
    const yoga = entryBurn(me, e({ activityId: 'yoga' })).net;
    expect(s.low).toBeCloseTo(300 + yoga * 0.8);
    expect(s.high).toBeCloseTo(300 + yoga * 1.2);
  });
});
