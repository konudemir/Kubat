import type { TemplateSet } from '../../types';
import { decodeTemplate, encodeTemplate, MAX_EXERCISES } from '../template';

const raw = (o: unknown) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
const text = (code: string) => Buffer.from(code, 'base64url').toString('utf8');
const mine = { name: 'Şahsi çekiş', equipment: 'machine', primaryMuscles: ['lats'], secondaryMuscles: [], instructions: ['Çek.'], tracking: 'weight_reps' as const };
const find = (id: string) => (id === 'my-id' ? { ...mine, custom: true } : id === 'gone' ? undefined : { ...mine, name: id, custom: false });
const set = (reps: number | null, x: Partial<TemplateSet> = {}): TemplateSet => ({ reps, weight_kg: null, type: 'normal', duration_seconds: null, distance_m: null, ...x });

describe('shared workout links', () => {
  const code = encodeTemplate(
    {
      name: 'Çekiş günü 💪',
      exercises: [
        { exerciseId: 'Leg_Press', name: 'Leg Press', restSeconds: 120, supersetId: 'secret-group', alternatives: ['my-id', 'Hack_Squat', 'gone'], sets: [{ reps: 12, weight_kg: 77.7, type: 'warmup' }, { reps: 8, weight_kg: 155.5 }] },
        { exerciseId: 'my-id', name: 'x', restSeconds: null, supersetId: 'secret-group', sets: [{ reps: null, weight_kg: 1 }] },
        { exerciseId: 'Plank', name: 'Plank', restSeconds: 0, sets: [{ reps: null, weight_kg: null, duration_seconds: 45 }] },
        { exerciseId: 'gone', name: 'Deleted one', restSeconds: 60, sets: [{ reps: 5, weight_kg: null, distance_m: 400 }] },
      ],
    },
    find,
  );

  it('brings the workout back: sets, rest, supersets, alternatives, custom exercises', () => {
    expect(code).toMatch(/^[\w-]+$/);
    const r = decodeTemplate(code)!;
    expect(r.name).toBe('Çekiş günü 💪');
    expect(r.custom).toEqual([mine, { name: 'Deleted one', equipment: 'other', primaryMuscles: [], secondaryMuscles: [], instructions: [], tracking: 'weight_reps' }]);
    expect(r.exercises).toEqual([
      { ref: 'Leg_Press', sets: [set(12, { type: 'warmup' }), set(8)], restSeconds: 120, group: 0, alternatives: [0, 'Hack_Squat'] },
      { ref: 0, sets: [set(null)], restSeconds: null, group: 0, alternatives: [] },
      { ref: 'Plank', sets: [set(null, { duration_seconds: 45 })], restSeconds: 0, group: null, alternatives: [] },
      { ref: 1, sets: [set(5, { distance_m: 400 })], restSeconds: 60, group: null, alternatives: [] },
    ]);
  });

  it('never carries weights or ids of the person sharing', () => {
    for (const secret of ['77.7', '155.5', 'my-id', 'secret-group']) expect(text(code)).not.toContain(secret);
  });

  it('rejects links that are not a workout', () => {
    for (const bad of [undefined, '', '%%%', code.slice(0, -9), raw([]), raw({ v: 1, id: 'Leg_Press' }), raw({ v: 1, n: 'A', x: [] }), raw({ v: 2, n: 'A', x: [{ i: 'Plank' }] }), raw({ v: 1, n: ' ', x: [{ i: 'Plank' }] }), raw({ v: 1, n: 'A', x: [{ i: 3 }, null, { i: '' }] })]) {
      expect(decodeTemplate(bad)).toBeNull();
    }
  });

  it('cleans junk values and keeps custom references right', () => {
    const r = decodeTemplate(raw({ v: 1, n: 'A', c: [{ n: '' }, { n: 'Ok' }], x: [{ i: 0 }, { i: 1, g: 4, r: -5, s: [[1e9, 9, 'x', -1], 'no'], a: [1, 0, 'Plank', 'Plank', {}] }] }))!;
    expect(r.custom.map((c) => c.name)).toEqual(['Ok']);
    expect(r.exercises).toEqual([{ ref: 0, sets: [set(null), set(null)], restSeconds: null, group: null, alternatives: ['Plank'] }]);
    expect(decodeTemplate(raw({ v: 1, n: 'A', x: Array(500).fill({ i: 'Plank' }) }))!.exercises).toHaveLength(MAX_EXERCISES);
  });
});
