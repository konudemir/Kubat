import { RING_ARCS } from '@/components/ringArcs';
import { arcOpacity, buildRings, caloriesArc, proteinArc, ringSummary, showsRing } from '../ring';

const local = (y: number, mo: number, d: number, h = 12) => new Date(y, mo - 1, d, h).toISOString();

describe('caloriesArc', () => {
  it('is hit at or under the goal', () => {
    expect(caloriesArc(1500, 2000)).toEqual({ hit: true });
    expect(caloriesArc(2000, 2000)).toEqual({ hit: true });
  });
  it('is close when a little over, fading to 0 at +25 %', () => {
    const a = caloriesArc(2100, 2000);
    expect(a).toMatchObject({ hit: false });
    expect(a && !a.hit && a.closeness).toBeCloseTo(0.8);
    expect(caloriesArc(2500, 2000)).toEqual({ hit: false, closeness: 0 });
    expect(caloriesArc(4000, 2000)).toEqual({ hit: false, closeness: 0 });
  });
  it('is null with nothing logged', () => {
    expect(caloriesArc(0, 2000)).toBeNull();
  });
});

describe('proteinArc', () => {
  it('is hit at 80 % of the goal', () => {
    expect(proteinArc(120, 150, true)).toEqual({ hit: true });
    expect(proteinArc(119, 150, true)).toMatchObject({ hit: false });
  });
  it('closeness grows from half the hit line', () => {
    expect(proteinArc(60, 150, true)).toEqual({ hit: false, closeness: 0 });
    const a = proteinArc(90, 150, true);
    expect(a && !a.hit && a.closeness).toBeCloseTo(0.5);
    expect(proteinArc(0, 150, true)).toEqual({ hit: false, closeness: 0 });
  });
  it('is null when no food was logged', () => {
    expect(proteinArc(0, 150, false)).toBeNull();
  });
});

describe('arcOpacity', () => {
  it('keeps hit clearly apart from close', () => {
    expect(arcOpacity({ hit: true })).toBe(1);
    expect(arcOpacity({ hit: false, closeness: 0.99 })).toBeLessThan(0.5);
    expect(arcOpacity({ hit: false, closeness: 0 })).toBe(0);
    expect(arcOpacity(null)).toBe(0);
  });
});

describe('buildRings + ringSummary', () => {
  const rings = buildRings({
    workouts: [{ started_at: local(2026, 11, 3, 23) }],
    byDay: new Map([
      ['2026-11-03', { calories: 1900, protein_g: 130 }],
      ['2026-11-04', { calories: 2300, protein_g: 140 }],
      ['2026-11-05', { calories: 800, protein_g: 20 }],
      ['2026-11-06', { calories: 0, protein_g: 0 }],
    ]),
    bodyDays: ['2026-11-07'],
    calorieGoal: 2000,
    proteinGoal: 150,
    partialDays: new Set(['2026-11-05']),
  });
  it('builds arcs per day', () => {
    expect(rings.get('2026-11-03')).toEqual({ workout: true, core: false, calories: { hit: true }, protein: { hit: true }, body: false, partial: false });
    expect(rings.get('2026-11-04')?.calories).toMatchObject({ hit: false });
    expect(rings.get('2026-11-04')?.protein).toEqual({ hit: true });
    expect(rings.get('2026-11-05')).toMatchObject({ partial: true, calories: null, protein: null });
    expect(rings.has('2026-11-06')).toBe(false);
    expect(rings.get('2026-11-07')?.body).toBe(true);
  });
  it('summarises the month', () => {
    expect(ringSummary(rings, '2026-11-01', '2026-11-30')).toEqual({ workoutDays: 1, loggedDays: 2, caloriesHit: 1, proteinHit: 2, bothHit: 1 });
  });
});

describe('showsRing', () => {
  it('draws from sign-up to today, and on any day with data', () => {
    expect(showsRing('2026-11-10', '2026-11-26', '2026-11-05', false)).toBe(true);
    expect(showsRing('2026-11-01', '2026-11-26', '2026-11-05', false)).toBe(false);
    expect(showsRing('2026-11-27', '2026-11-26', '2026-11-05', false)).toBe(false);
    expect(showsRing('2026-10-01', '2026-11-26', '2026-11-05', true)).toBe(true);
    expect(showsRing('2026-11-10', '2026-11-26', null, false)).toBe(false);
  });
});

describe('DayRing geometry', () => {
  it('splits the circle in 9 parts: workout 2, core 1, calories 3, protein 3', () => {
    const slot = ([a, b]: readonly [number, number]) => b - a + 14; // arc + one gap
    expect(slot(RING_ARCS.top)).toBe(80);
    expect(slot(RING_ARCS.core)).toBe(40);
    expect(slot(RING_ARCS.left)).toBe(120);
    expect(slot(RING_ARCS.right)).toBe(120);
    expect(RING_ARCS.core[0] - RING_ARCS.top[1]).toBe(14);
    expect(RING_ARCS.right[0] - RING_ARCS.core[1]).toBe(14);
  });
});

describe('core workouts on the ring', () => {
  it('lights the core arc for core workouts and the workout arc for the rest', () => {
    const rings = buildRings({
      workouts: [
        { id: 'a', started_at: '2026-11-03T10:00:00' },
        { id: 'b', started_at: '2026-11-04T10:00:00' },
        { id: 'c', started_at: '2026-11-04T18:00:00' },
      ],
      coreWorkouts: new Set(['a', 'c']),
      byDay: new Map(),
      bodyDays: [],
      calorieGoal: 2000,
      proteinGoal: 150,
    });
    expect(rings.get('2026-11-03')).toMatchObject({ workout: false, core: true });
    expect(rings.get('2026-11-04')).toMatchObject({ workout: true, core: true });
    expect(ringSummary(rings, '2026-11-01', '2026-11-30').workoutDays).toBe(2);
  });
});
