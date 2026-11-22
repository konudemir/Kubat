import { ALL_BUILTIN_EXERCISES as BUILTIN_EXERCISES } from '../../data';
import { missingStarters, stableUuid, starterSets, STARTER_TEMPLATES } from '../starterTemplates';

describe('starter templates', () => {
  it('are Push, Pull, Legs using bundled exercises with matching names', () => {
    expect(STARTER_TEMPLATES.map((t) => t.name)).toEqual(['Push', 'Pull', 'Legs']);
    const byId = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e.name]));
    for (const t of STARTER_TEMPLATES) {
      expect(t.exercises.length).toBeGreaterThanOrEqual(5);
      for (const e of t.exercises) expect(byId.get(e.exerciseId)).toBe(e.name);
    }
  });
  it('builds target sets with reps and empty weight', () => {
    expect(starterSets({ exerciseId: 'x', name: 'x', sets: 3, reps: 10, restSeconds: 60 })).toEqual([
      { reps: 10, weight_kg: null },
      { reps: 10, weight_kg: null },
      { reps: 10, weight_kg: null },
    ]);
  });
  it('makes stable, valid, distinct uuids', () => {
    const a = stableUuid('u1:tpl:push');
    expect(a).toBe(stableUuid('u1:tpl:push'));
    expect(a).not.toBe(stableUuid('u2:tpl:push'));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('only seeds what is missing', () => {
    expect(missingStarters([], 'u1').map((t) => t.key)).toEqual(['push', 'pull', 'legs']);
    expect(missingStarters([{ id: stableUuid('u1:tpl:push'), name: 'My push' }], 'u1').map((t) => t.key)).toEqual(['pull', 'legs']);
    expect(missingStarters([{ id: 'x', name: 'Legs' }, { id: 'y', name: 'Pull day' }], 'u1').map((t) => t.key)).toEqual(['push']);
  });
});
