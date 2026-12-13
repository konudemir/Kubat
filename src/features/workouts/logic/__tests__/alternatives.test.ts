import { blankSetsLike, expandAlternatives, neighbourOption, readAltMap, slotOptions, switchSlot, withAlternative } from '../alternatives';
import type { ActiveExercise } from '../../types';

let n = 0;
const id = () => `id${++n}`;
const ex = (): ActiveExercise => ({
  id: 'slot',
  exerciseId: 'bench',
  name: 'Bench',
  notes: '',
  restSeconds: 90,
  tracking: 'weight_reps',
  templateAlts: ['db-bench'],
  sets: [
    { id: 's1', weightKg: 80, reps: 8, done: true, type: 'normal' },
    { id: 's2', weightKg: 80, reps: 8, done: false, type: 'normal' },
  ],
});

describe('exercise alternatives', () => {
  it('lists options: base, template, own; no duplicates', () => {
    expect(slotOptions(ex(), { bench: ['machine-press', 'db-bench'] })).toEqual(['bench', 'db-bench', 'machine-press']);
    expect(slotOptions({ exerciseId: 'x' }, {})).toEqual(['x']);
  });
  it('wraps between neighbours', () => {
    const o = ['a', 'b', 'c'];
    expect(neighbourOption(o, 'a', 1)).toBe('b');
    expect(neighbourOption(o, 'a', -1)).toBe('c');
    expect(neighbourOption(['a'], 'a', 1)).toBeNull();
  });
  it('switches and keeps each alternative\'s sets', () => {
    const a = switchSlot(ex(), { id: 'db-bench', name: 'DB bench' }, id);
    expect(a.id).toBe('slot');
    expect(a.exerciseId).toBe('db-bench');
    expect(a.baseId).toBe('bench');
    expect(a.sets).toHaveLength(2);
    expect(a.sets.every((s) => !s.done && s.weightKg === null && s.reps === 8)).toBe(true);
    const back = switchSlot(a, { id: 'bench', name: 'Bench' }, id);
    expect(back.sets[0]).toMatchObject({ id: 's1', done: true, weightKg: 80 });
    expect(back.stash?.['db-bench']).toBeDefined();
    expect(back.stash?.bench).toBeUndefined();
  });
  it('saves stashed alternatives with done sets as extra exercises', () => {
    const a = switchSlot(ex(), { id: 'db-bench', name: 'DB bench' }, id);
    const out = expandAlternatives([a]);
    expect(out.map((e) => e.exerciseId)).toEqual(['db-bench', 'bench']);
    expect(out[1].id).toBe(a.stash?.bench.rowId);
    const untouched = switchSlot(a, { id: 'bench', name: 'Bench' }, id);
    expect(expandAlternatives([untouched]).map((e) => e.exerciseId)).toEqual(['bench']);
  });
  it('edits lists and reads jsonb safely', () => {
    expect(withAlternative(['a'], 'x', 'b', true)).toEqual(['a', 'b']);
    expect(withAlternative(['a'], 'x', 'x', true)).toEqual(['a']);
    expect(withAlternative(['a', 'b'], 'x', 'a', false)).toEqual(['b']);
    expect(readAltMap({ a: ['b', 'a', 3], c: 'no', d: [] })).toEqual({ a: ['b'] });
    expect(blankSetsLike([], id)).toHaveLength(1);
  });
});
