import { deleteWordMatches, versionLabel } from '../display';
import { STRINGS } from '../strings';

describe('versionLabel', () => {
  it('translates the draft suffix', () => {
    expect(versionLabel('2026-11-21-draft', 'en')).toBe('2026-11-21 (draft)');
    expect(versionLabel('2026-11-21-draft', 'tr')).toBe('2026-11-21 (taslak)');
    expect(versionLabel('2026-12-01', 'tr')).toBe('2026-12-01');
  });
});

describe('deleteWordMatches', () => {
  it('uses the word of each language', () => {
    expect(deleteWordMatches('DELETE', 'en')).toBe(true);
    expect(deleteWordMatches(' delete ', 'en')).toBe(true);
    expect(deleteWordMatches('SİL', 'en')).toBe(false);
    expect(deleteWordMatches('SİL', 'tr')).toBe(true);
    expect(deleteWordMatches('sil', 'tr')).toBe(true);
    expect(deleteWordMatches('SIL', 'tr')).toBe(true);
    expect(deleteWordMatches('DELETE', 'tr')).toBe(false);
  });

  it('matches the word shown in the label', () => {
    expect(deleteWordMatches(STRINGS.en.deleteWord, 'en')).toBe(true);
    expect(deleteWordMatches(STRINGS.tr.deleteWord, 'tr')).toBe(true);
  });
});
