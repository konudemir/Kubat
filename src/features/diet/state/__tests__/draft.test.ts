import { today } from '@/lib/dates';
import { useDietDay } from '../day';
import { useMealDraft } from '../draft';

// Persisted stores need AsyncStorage (hoisted above the imports by babel-jest).
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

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

describe('diet day midnight rollover', () => {
  it('follows today only while the user is on today', () => {
    useDietDay.setState({ day: '2026-11-20', followsToday: true, dir: 1 });
    useDietDay.getState().rollToToday('2026-11-21');
    expect(useDietDay.getState().day).toBe('2026-11-21');
    useDietDay.setState({ day: '2026-11-15', followsToday: false });
    useDietDay.getState().rollToToday('2026-11-22');
    expect(useDietDay.getState().day).toBe('2026-11-15');
  });
});
