import { addCrashEntry, crashLogText, MAX_ENTRIES, parseCrashLog, toCrashEntry } from '../logic';

const at = new Date('2026-11-24T18:00:00Z');

describe('crash log', () => {
  it('turns anything thrown into an entry', () => {
    const e = toCrashEntry(new TypeError('boom'), true, 'js', '2026-11-24.2', at);
    expect(e).toMatchObject({ name: 'TypeError', message: 'boom', fatal: true, source: 'js', build: '2026-11-24.2', at: at.toISOString() });
    expect(toCrashEntry('plain', false, 'js', 'b', at).message).toBe('plain');
    expect(toCrashEntry({ code: 7 }, false, 'js', 'b', at).message).toBe('{"code":7}');
    expect(toCrashEntry(null, false, 'js', 'b', at).message).toBe('null');
    expect(toCrashEntry(undefined, false, 'js', 'b', at).message).toBe('undefined');
  });
  it('clips huge messages and stacks', () => {
    const err = new Error('x'.repeat(5000));
    err.stack = 'y'.repeat(10000);
    const e = toCrashEntry(err, false, 'js', 'b', at);
    expect(e.message.length).toBeLessThanOrEqual(501);
    expect(e.stack.length).toBeLessThanOrEqual(4001);
  });
  it('keeps the newest entries first, capped', () => {
    let list = [] as ReturnType<typeof addCrashEntry>;
    for (let i = 0; i < MAX_ENTRIES + 5; i++) list = addCrashEntry(list, toCrashEntry(`e${i}`, false, 'js', 'b', at));
    expect(list).toHaveLength(MAX_ENTRIES);
    expect(list[0].message).toBe(`e${MAX_ENTRIES + 4}`);
  });
  it('reads stored data defensively', () => {
    expect(parseCrashLog(null)).toEqual([]);
    expect(parseCrashLog('not json')).toEqual([]);
    expect(parseCrashLog('{"a":1}')).toEqual([]);
    const good = toCrashEntry('ok', false, 'js', 'b', at);
    expect(parseCrashLog(JSON.stringify([good, { junk: true }, 5]))).toEqual([good]);
  });
  it('formats a copyable text', () => {
    const txt = crashLogText([toCrashEntry(new Error('boom'), true, 'tab-swipe', '2026-11-24.2', at)]);
    expect(txt).toContain('FATAL · tab-swipe · build 2026-11-24.2');
    expect(txt).toContain('Error: boom');
  });
});
