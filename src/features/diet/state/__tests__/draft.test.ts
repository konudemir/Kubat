jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import { today } from '@/lib/dates';
import { useMealDraft } from '../draft';
import { useDietDay } from '../day';

describe('meal draft', () => {
  it('falls back to today when reset with an empty date (cleared draft)', () => {
    useMealDraft.getState().reset('', 'lunch');
    expect(useMealDraft.getState().date).toBe(today());
    expect(useMealDraft.getState().slot).toBe('lunch');
  });
  it('keeps an explicit date', () => {
    useMealDraft.getState().reset('2026-11-18', 'dinner');
    expect(useMealDraft.getState().date).toBe('2026-11-18');
  });
});

describe('diet day direction', () => {
  it('records the direction of the last change', () => {
    useDietDay.getState().setDay('2026-11-20');
    useDietDay.getState().setDay('2026-11-19');
    expect(useDietDay.getState().dir).toBe(-1);
    useDietDay.getState().setDay('2026-11-21');
    expect(useDietDay.getState().dir).toBe(1);
  });
});
