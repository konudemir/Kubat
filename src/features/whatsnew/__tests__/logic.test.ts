import { RELEASE_NOTES } from '@/lib/releaseNotes';
import { BUILD_LABEL } from '@/lib/version';
import { compareLabels, notesToShow } from '../logic';

const n = (label: string) => ({ label, title: label, notes: ['x'] });
const all = [n('2026-11-20.3'), n('2026-11-20.10'), n('2026-11-21.1'), n('2026-11-20.5')];

describe('compareLabels', () => {
  it('orders by date then numeric suffix', () => {
    expect(compareLabels('2026-11-20.9', '2026-11-20.10')).toBeLessThan(0);
    expect(compareLabels('2026-11-21.1', '2026-11-20.10')).toBeGreaterThan(0);
    expect(compareLabels('2026-11-20.4', '2026-11-20.4')).toBe(0);
  });
});

describe('notesToShow', () => {
  it('shows nothing when already seen', () => {
    expect(notesToShow('2026-11-21.1', '2026-11-21.1', all)).toEqual([]);
  });
  it('on first run shows everything since the pre-release-notes baseline', () => {
    expect(notesToShow(null, '2026-11-20.10', all).map((x) => x.label)).toEqual(['2026-11-20.10', '2026-11-20.5']);
  });
  it('shows everything since the last seen version, newest first', () => {
    expect(notesToShow('2026-11-20.4', '2026-11-21.1', all).map((x) => x.label)).toEqual(['2026-11-21.1', '2026-11-20.10', '2026-11-20.5']);
    expect(notesToShow('2026-11-20.5', '2026-11-21.1', all).map((x) => x.label)).toEqual(['2026-11-21.1', '2026-11-20.10']);
  });
  it('ignores notes newer than the running build', () => {
    expect(notesToShow('2026-11-20.4', '2026-11-20.5', all).map((x) => x.label)).toEqual(['2026-11-20.5']);
  });
});

describe('RELEASE_NOTES', () => {
  it('has an entry for the current build label with 3–6 bullets', () => {
    const cur = RELEASE_NOTES.find((r) => r.label === BUILD_LABEL);
    expect(cur).toBeDefined();
    expect(cur!.notes.length).toBeGreaterThanOrEqual(3);
    expect(cur!.notes.length).toBeLessThanOrEqual(6);
  });
  it('is sorted newest first with unique labels', () => {
    const labels = RELEASE_NOTES.map((r) => r.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect([...labels].sort((a, b) => compareLabels(b, a))).toEqual(labels);
  });
});
