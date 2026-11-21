import { frequentOf, groupEntries, recentOf, searchCandidates, type Candidate } from '../search';

const c = (name: string, o: Partial<Candidate<null>> = {}): Candidate<null> => ({ key: name, kind: 'entry', name, kcal: 100, count: 1, last: '', favorite: false, ref: null, ...o });

describe('groupEntries', () => {
  it('keeps the newest entry per title and counts logs', () => {
    const g = groupEntries([
      { title: 'Oats', logged_at: '2026-11-01T08:00:00Z' },
      { title: 'oats ', logged_at: '2026-11-03T08:00:00Z' },
      { title: 'Chicken bowl', logged_at: '2026-11-02T13:00:00Z' },
    ]);
    expect(g.map((x) => [x.entry.logged_at, x.count])).toEqual([
      ['2026-11-03T08:00:00Z', 2],
      ['2026-11-02T13:00:00Z', 1],
    ]);
  });
});

describe('recent & frequent', () => {
  const list = [c('A', { last: '2026-11-01', count: 3 }), c('B', { last: '2026-11-05', count: 1 }), c('C', { last: '2026-11-03', count: 5 }), c('F', { kind: 'food' })];
  it('recent = entries by last log', () => expect(recentOf(list).map((x) => x.name)).toEqual(['B', 'C', 'A']));
  it('frequent = logged 2+ times, most often first', () => expect(frequentOf(list).map((x) => x.name)).toEqual(['C', 'A']));
});

describe('searchCandidates', () => {
  const list = [
    c('Greek yogurt', { kind: 'food' }),
    c('Yogurt bowl with berries', { count: 4, last: '2026-11-04' }),
    c('Frozen yogurt', { count: 1 }),
    c('Chicken rice', { favorite: true }),
  ];
  it('empty query → nothing', () => expect(searchCandidates(list, '  ')).toEqual([]));
  it('prefix beats word-start; ties → favorites, frequency, recency, then A–Z', () => {
    expect(searchCandidates(list, 'yog').map((x) => x.name)).toEqual(['Yogurt bowl with berries', 'Frozen yogurt', 'Greek yogurt']);
  });
  it('word-start beats a match inside a word', () => {
    const l = [c('Yoghurt'), c('Soy milk'), c('Ahoy chips')];
    expect(searchCandidates(l, 'oy').map((x) => x.name)).toEqual(['Ahoy chips', 'Soy milk']);
    expect(searchCandidates([c('Soy milk'), c('Oyster')], 'oy').map((x) => x.name)).toEqual(['Oyster', 'Soy milk']);
  });
  it('every word must match, case-insensitive', () => {
    expect(searchCandidates(list, 'BOWL berr').map((x) => x.name)).toEqual(['Yogurt bowl with berries']);
    expect(searchCandidates(list, 'chicken pasta')).toEqual([]);
  });
  it('respects the limit', () => expect(searchCandidates(list, 'o', 2)).toHaveLength(2));
});
