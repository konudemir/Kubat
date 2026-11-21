import { bestSet, e1rmTimeline, estimate1RM, historicBest, previousForSets, previousSets, prIndex, sessionStats, totalVolume } from '../strength';

describe('estimate1RM (Epley)', () => {
  it('1 rep = weight', () => expect(estimate1RM(100, 1)).toBe(100));
  it('100 x 10 = 133.3', () => expect(estimate1RM(100, 10)).toBe(133.3));
  it('0 reps or weight = 0', () => {
    expect(estimate1RM(0, 10)).toBe(0);
    expect(estimate1RM(100, 0)).toBe(0);
  });
});

describe('volume & best set', () => {
  const sets = [
    { weight_kg: 40, reps: 10, set_type: 'warmup' },
    { weight_kg: 100, reps: 5 },
    { weight_kg: 90, reps: 8 },
  ];
  it('excludes warmups from volume', () => expect(totalVolume(sets)).toBe(1220));
  it('best set by e1RM', () => expect(bestSet(sets)).toEqual({ weight_kg: 100, reps: 5 }));
  it('no best set when empty', () => expect(bestSet([])).toBeNull());
  it('historicBest', () => expect(historicBest(sets)).toBe(116.7));
});

describe('prIndex', () => {
  it('finds the set that beats history', () => {
    expect(prIndex([{ weight_kg: 100, reps: 5 }, { weight_kg: 105, reps: 5 }], 115)).toBe(1);
  });
  it('no PR when not beaten', () => expect(prIndex([{ weight_kg: 100, reps: 5 }], 120)).toBe(-1));
  it('no PR on first ever session', () => expect(prIndex([{ weight_kg: 100, reps: 5 }], null)).toBe(-1));
  it('ignores warmups', () => expect(prIndex([{ weight_kg: 200, reps: 5, set_type: 'warmup' }], 100)).toBe(-1));
});

describe('previousSets & timeline', () => {
  const h = [
    { workout_id: 'a', performed_at: '2026-11-01T10:00:00Z', position: 1, weight_kg: 60, reps: 8 },
    { workout_id: 'a', performed_at: '2026-11-01T10:00:00Z', position: 0, weight_kg: 60, reps: 10 },
    { workout_id: 'b', performed_at: '2026-11-08T10:00:00Z', position: 0, weight_kg: 65, reps: 8 },
    { workout_id: 'c', performed_at: '2026-11-15T10:00:00Z', position: 0, weight_kg: 70, reps: 5 },
  ];
  it('returns the latest workout sets in order', () => {
    expect(previousSets(h).map((s) => s.workout_id)).toEqual(['c']);
  });
  it('can exclude the current workout', () => {
    expect(previousSets(h, 'c').map((s) => s.weight_kg)).toEqual([65]);
  });
  it('orders sets by position', () => {
    expect(previousSets(h.filter((s) => s.workout_id === 'a')).map((s) => s.reps)).toEqual([10, 8]);
  });
  it('timeline: best e1RM per workout, sorted by date', () => {
    expect(e1rmTimeline(h).map((p) => p.e1rm)).toEqual([80, 82.3, 81.7]);
  });
});

describe('previousForSets (PREVIOUS column)', () => {
  const prev = [
    { set_type: 'warmup', weight_kg: 40, reps: 10 },
    { set_type: 'normal', weight_kg: 80, reps: 8 },
    { set_type: 'normal', weight_kg: 80, reps: 7 },
    { set_type: 'failure', weight_kg: 75, reps: 9 },
  ];
  const t = (type: 'normal' | 'warmup' | 'drop' | 'failure') => ({ type });

  it('matches working sets by order, skipping warm-ups', () => {
    const r = previousForSets(prev, [t('normal'), t('normal'), t('normal')]);
    expect(r.map((p) => p?.reps)).toEqual([8, 7, 9]);
  });

  it('matches warm-ups with warm-ups', () => {
    const r = previousForSets(prev, [t('warmup'), t('normal')]);
    expect(r.map((p) => p?.weight_kg)).toEqual([40, 80]);
  });

  it('a new warm-up does not shift the working sets', () => {
    const r = previousForSets(prev, [t('warmup'), t('warmup'), t('normal')]);
    expect(r.map((p) => p?.weight_kg)).toEqual([40, undefined, 80]);
  });

  it('extra sets beyond last session have no previous', () => {
    const r = previousForSets(prev.slice(0, 2), [t('normal'), t('normal')]);
    expect(r[0]?.reps).toBe(8);
    expect(r[1]).toBeUndefined();
  });

  it('no history → all undefined', () => {
    expect(previousForSets([], [t('normal'), t('warmup')])).toEqual([undefined, undefined]);
  });

  it('drop / failure sets count as working sets', () => {
    const r = previousForSets(prev, [t('normal'), t('drop'), t('failure')]);
    expect(r.map((p) => p?.reps)).toEqual([8, 7, 9]);
  });
});

describe('sessionStats (workout header)', () => {
  it('counts done sets and working volume only', () => {
    const s = sessionStats([
      {
        sets: [
          { weightKg: 40, reps: 10, done: true, type: 'warmup' },
          { weightKg: 100, reps: 5, done: true, type: 'normal' },
          { weightKg: 100, reps: 5, done: false, type: 'normal' },
        ],
      },
      { sets: [{ weightKg: null, reps: 12, done: true, type: 'normal' }] },
    ]);
    expect(s).toEqual({ volumeKg: 500, doneSets: 3, totalSets: 4 });
  });
});
