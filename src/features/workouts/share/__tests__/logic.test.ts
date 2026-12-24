import type { Exercise } from '../../types';
import { appLink, decodeShared, encodeShared, MAX_NAME, shareLink } from '../logic';

const custom: Exercise = {
  id: 'my-id', name: 'Göğüs presi 💪 (şahsi)', equipment: 'machine', category: 'strength', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'],
  instructions: ['Otur.', 'İt & çek?'], custom: true, tracking: 'duration', tips: [], mistakes: [],
};
const raw = (o: unknown) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');

describe('shared exercise links', () => {
  it('brings a custom exercise back exactly, without its id', () => {
    const code = encodeShared(custom);
    expect(code).toMatch(/^[\w-]+$/);
    expect(Buffer.from(code, 'base64url').toString('utf8')).not.toContain('my-id');
    expect(decodeShared(code)).toEqual({
      kind: 'custom', name: custom.name, equipment: 'machine', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'], instructions: custom.instructions, tracking: 'duration',
    });
  });

  it('sends a built-in exercise as its id', () => {
    expect(decodeShared(encodeShared({ ...custom, custom: false, id: 'Arnold_Press' }))).toEqual({ kind: 'builtin', id: 'Arnold_Press' });
  });

  it('rejects broken links', () => {
    const code = encodeShared(custom);
    for (const bad of [undefined, '', '%%%', 'abc', code.slice(0, -9), raw(null), raw([]), raw({ v: 2, n: 'X' }), raw({ v: 1, n: '  ' }), raw({ v: 1, n: 5 }), 'a'.repeat(100_001)]) {
      expect(decodeShared(bad)).toBeNull();
    }
  });

  it('drops values Kubat does not know', () => {
    const r = decodeShared(raw({ v: 1, n: 'x'.repeat(500), e: 'laser', p: ['chest', 'chest', 'tail', 3], s: ['chest', 'biceps'], i: ['ok', 7, ' '], t: 'magic' }));
    expect(r).toEqual({ kind: 'custom', name: 'x'.repeat(MAX_NAME), equipment: 'other', primaryMuscles: ['chest'], secondaryMuscles: ['biceps'], instructions: ['ok'], tracking: 'weight_reps' });
  });

  it('builds the web and app links', () => {
    expect(shareLink('https://kubat.pages.dev', 'abc')).toBe('https://kubat.pages.dev/shared-exercise#abc');
    expect(appLink('abc')).toBe('kubat://shared-exercise?d=abc');
  });
});
