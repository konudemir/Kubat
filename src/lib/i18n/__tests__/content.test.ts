/** Turkish versions of bundled content: every exercise and every release note. */
import { ALL_BUILTIN_EXERCISES } from '@/features/workouts/data';
import { EXERCISES_TR } from '@/features/workouts/data/tr';
import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { RELEASE_NOTES_TR } from '@/lib/releaseNotesTr';

const ENGLISH = /\b(the|and|your|you|with|to|of|for|until|keep|back)\b/i;

describe('Turkish exercise library', () => {
  it('has every bundled exercise with the same number of steps, tips and mistakes', () => {
    const bad: string[] = [];
    for (const e of ALL_BUILTIN_EXERCISES) {
      const tr = EXERCISES_TR[e.id];
      if (!tr) bad.push(`missing: ${e.id}`);
      else if (tr.steps.length !== e.instructions.length || tr.tips.length !== (e.tips ?? []).length || tr.mistakes.length !== (e.mistakes ?? []).length) bad.push(`shape: ${e.id}`);
    }
    expect(bad).toEqual([]);
    expect(Object.keys(EXERCISES_TR).sort()).toEqual(ALL_BUILTIN_EXERCISES.map((e) => e.id).sort());
  });

  it('no English words in the Turkish text', () => {
    const notTr = Object.entries(EXERCISES_TR).flatMap(([id, tr]) => [...tr.steps, ...tr.tips, ...tr.mistakes].filter((s) => ENGLISH.test(s.replace(/EZ|Smith|Pec Deck|T-Bar|Arnold|Pallof/g, ''))).map((s) => `${id}: ${s}`));
    expect(notTr).toEqual([]);
  });
});

describe('Turkish release notes', () => {
  it('cover every entry with the same number of bullets', () => {
    const bad = RELEASE_NOTES.filter((n) => RELEASE_NOTES_TR[n.label]?.notes.length !== n.notes.length).map((n) => n.label);
    expect(bad).toEqual([]);
    expect(Object.keys(RELEASE_NOTES_TR).sort()).toEqual(RELEASE_NOTES.map((n) => n.label).sort());
  });
});
