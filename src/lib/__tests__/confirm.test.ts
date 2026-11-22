import { answerConfirm, confirm, isDestructive, useConfirm } from '../confirm';

describe('confirm (in-app sheet)', () => {
  it('resolves true / false from the answer', async () => {
    const p = confirm('Delete workout?', 'Push day');
    expect(useConfirm.getState().current).toMatchObject({ title: 'Delete workout?', message: 'Push day', confirmText: 'Delete', destructive: true });
    answerConfirm(true);
    await expect(p).resolves.toBe(true);
    expect(useConfirm.getState().current).toBeNull();
    const q = confirm('Replace current workout?', '', 'Replace');
    answerConfirm(false);
    await expect(q).resolves.toBe(false);
  });
  it('a newer request cancels an unanswered one', async () => {
    const a = confirm('A');
    const b = confirm('B', '', 'Finish');
    await expect(a).resolves.toBe(false);
    expect(useConfirm.getState().current?.title).toBe('B');
    answerConfirm(true);
    await expect(b).resolves.toBe(true);
  });
  it('red button only for data-losing actions', () => {
    expect(isDestructive('Discard')).toBe(true);
    expect(isDestructive('Sign out')).toBe(true);
    expect(isDestructive('Delete everything')).toBe(true);
    expect(isDestructive('Replace')).toBe(false);
    expect(isDestructive('Finish')).toBe(false);
  });
});
