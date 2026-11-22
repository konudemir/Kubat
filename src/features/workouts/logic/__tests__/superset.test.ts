import { linkedWithNext, linkWithNextAt, supersetAt, unlinkAt } from '../superset';

const ex = (...groups: (string | null)[]) => groups.map((g, i) => ({ n: i, supersetId: g }));
let k = 0;
const id = () => `g${++k}`;

describe('supersets', () => {
  beforeEach(() => (k = 0));
  it('links two exercises and extends a group', () => {
    let l = linkWithNextAt(ex(null, null, null), 0, id);
    expect(l.map((e) => e.supersetId)).toEqual(['g1', 'g1', null]);
    l = linkWithNextAt(l, 1, id);
    expect(l.map((e) => e.supersetId)).toEqual(['g1', 'g1', 'g1']);
    expect(linkedWithNext(l, 0)).toBe(true);
    expect(linkWithNextAt(l, 2, id)).toEqual(l); // last item: nothing to link
  });
  it('merges two groups', () => {
    const l = linkWithNextAt(ex('a', 'a', 'b', 'b'), 1, id);
    expect(l.map((e) => e.supersetId)).toEqual(['a', 'a', 'a', 'a']);
  });
  it('unlinks and dissolves a group of one', () => {
    expect(unlinkAt(ex('a', 'a', 'a'), 1).map((e) => e.supersetId)).toEqual(['a', null, 'a']);
    expect(unlinkAt(ex('a', 'a', null), 0).map((e) => e.supersetId)).toEqual([null, null, null]);
  });
  it('labels groups A, B in order and rests after the last member', () => {
    const l = ex('x', 'x', null, 'y', 'y', 'y');
    expect(supersetAt(l, 0)).toEqual({ label: 'A', restAfter: false, first: true, last: false });
    expect(supersetAt(l, 1)).toEqual({ label: 'A', restAfter: true, first: false, last: true });
    expect(supersetAt(l, 2)).toBeNull();
    expect(supersetAt(l, 4)?.label).toBe('B');
    expect(supersetAt(ex('lonely', null), 0)).toBeNull();
  });
});
