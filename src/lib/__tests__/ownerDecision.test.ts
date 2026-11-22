import { ownerDecision } from '../ownerDecision';

describe('ownerDecision', () => {
  it('keeps data of the same account', () => {
    expect(ownerDecision('a', 'a', 'a')).toBe('ready');
  });
  it('adopts a fresh install or a pre-guard install of the same account', () => {
    expect(ownerDecision('a', null, null)).toBe('adopt');
    expect(ownerDecision('a', null, 'a')).toBe('adopt');
  });
  it('wipes when another account owns the local data', () => {
    expect(ownerDecision('b', 'a', 'a')).toBe('wipe');
    expect(ownerDecision('b', null, 'a')).toBe('wipe');
  });
});
