import type { ActiveWorkout } from '../../types';
import { STALE_WORKOUT_MS, staleDurationSeconds, staleWorkoutAction } from '../stale';

const H = 3600_000;
const set = (done: boolean, completedAt?: number) => ({ id: 's', weight: '', reps: '', done, completedAt, type: 'normal' }) as never;
const w = (startedAt: number, sets: ReturnType<typeof set>[], extra: Partial<ActiveWorkout> = {}): ActiveWorkout =>
  ({ id: 'w', name: 'X', templateId: null, startedAt, notes: '', exercises: [{ id: 'e', exerciseId: 'Pullups', name: 'Pull-Up', sets }], ...extra }) as ActiveWorkout;

describe('forgotten workouts', () => {
  const now = 100 * H;
  it('leaves recent and special workouts alone', () => {
    expect(staleWorkoutAction(null, now)).toBe('none');
    expect(staleWorkoutAction(w(now - 5 * H, [set(false)]), now)).toBe('none');
    expect(staleWorkoutAction(w(now - 30 * H, [set(true)], { editing: true }), now)).toBe('none');
    expect(staleWorkoutAction(w(now - 30 * H, [set(true)], { durationOverride: 3600 }), now)).toBe('none');
  });
  it('discards empty ones and asks about ones with completed sets after 6 hours', () => {
    expect(staleWorkoutAction(w(now - STALE_WORKOUT_MS - 1, [set(false)]), now)).toBe('discard');
    expect(staleWorkoutAction(w(now - 7 * H, []), now)).toBe('discard');
    expect(staleWorkoutAction(w(now - 7 * H, [set(true, now - 6.5 * H)]), now)).toBe('ask');
  });
  it('saves the duration up to the last completed set', () => {
    const start = now - 8 * H;
    expect(staleDurationSeconds(w(start, [set(true, start + 45 * 60_000), set(false)]))).toBe(45 * 60);
    expect(staleDurationSeconds(w(start, [set(true)]))).toBe(60);
  });
});
