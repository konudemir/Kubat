import { bestScore, columnsFor, durationEditText, formatClock, parseDuration, prIndexFor, setHasValues, setLabel, setScore } from '../tracking';

describe('time input', () => {
  it('parses clock text and plain numbers in the cell unit', () => {
    expect(parseDuration('1:30', 'sec')).toBe(90);
    expect(parseDuration('1:02:03', 'min')).toBe(3723);
    expect(parseDuration('45', 'sec')).toBe(45);
    expect(parseDuration('30', 'min')).toBe(1800);
    expect(parseDuration('2,5', 'min')).toBe(150);
    expect(parseDuration('', 'sec')).toBeNull();
    expect(parseDuration('abc', 'sec')).toBeNull();
    expect(parseDuration('1:-2', 'sec')).toBeNull();
  });
  it('formats seconds as a clock', () => {
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(45)).toBe('0:45');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(null)).toBe('');
  });
  it('edit text round-trips', () => {
    expect(durationEditText(1800, 'min')).toBe('30');
    expect(durationEditText(90, 'min')).toBe('1.5');
    expect(durationEditText(90, 'sec')).toBe('90');
    expect(parseDuration(durationEditText(1830, 'min'), 'min')).toBe(1830);
  });
});

describe('columns and labels', () => {
  it('columns per tracking', () => {
    expect(columnsFor('weight_reps')).toEqual({ left: 'weight', right: 'reps' });
    expect(columnsFor('bodyweight')).toEqual({ left: 'added', right: 'reps' });
    expect(columnsFor('duration')).toEqual({ left: null, right: 'time' });
    expect(columnsFor('cardio')).toEqual({ left: 'distance', right: 'time' });
  });
  it('labels', () => {
    expect(setLabel('weight_reps', { weight_kg: 60, reps: 8 }, 'kg', 'km')).toBe('60 kg × 8');
    expect(setLabel('bodyweight', { weight_kg: 0, reps: 12 }, 'kg', 'km')).toBe('BW × 12');
    expect(setLabel('bodyweight', { weight_kg: 10, reps: 8 }, 'kg', 'km')).toBe('BW +10 kg × 8');
    expect(setLabel('duration', { weight_kg: 0, reps: 0, duration_seconds: 75 }, 'kg', 'km')).toBe('1:15');
    expect(setLabel('cardio', { weight_kg: 0, reps: 0, duration_seconds: 1800, distance_m: 5000 }, 'kg', 'km')).toBe('5.00 km · 30:00');
    expect(setLabel('cardio', { weight_kg: 0, reps: 0, duration_seconds: 1200, distance_m: null }, 'kg', 'mi')).toBe('20:00');
  });
});

describe('PR scores', () => {
  it('scores by tracking, warm-ups never score', () => {
    expect(setScore('weight_reps', { weight_kg: 100, reps: 5 })).toBeCloseTo(116.7, 1);
    expect(setScore('bodyweight', { weight_kg: 5, reps: 10 })).toBe(12);
    expect(setScore('duration', { weight_kg: 0, reps: 0, duration_seconds: 90 })).toBe(90);
    expect(setScore('cardio', { weight_kg: 0, reps: 0, distance_m: 5000, duration_seconds: 1800 })).toBe(5000);
    expect(setScore('duration', { weight_kg: 0, reps: 0, duration_seconds: 90, set_type: 'warmup' })).toBe(0);
  });
  it('finds a PR only when the history is beaten', () => {
    const hist = [{ weight_kg: 0, reps: 0, duration_seconds: 60 }];
    const best = bestScore('duration', hist);
    expect(best).toBe(60);
    expect(prIndexFor('duration', [{ weight_kg: 0, reps: 0, duration_seconds: 50 }, { weight_kg: 0, reps: 0, duration_seconds: 75 }], best)).toBe(1);
    expect(prIndexFor('duration', [{ weight_kg: 0, reps: 0, duration_seconds: 60 }], best)).toBe(-1);
    expect(prIndexFor('duration', [{ weight_kg: 0, reps: 0, duration_seconds: 75 }], null)).toBe(-1);
  });
  it('knows when a set can be ticked', () => {
    expect(setHasValues('duration', { weightKg: null, reps: null, durationSec: 30 })).toBe(true);
    expect(setHasValues('duration', { weightKg: null, reps: 10 })).toBe(false);
    expect(setHasValues('cardio', { weightKg: null, reps: null, distanceM: 1000 })).toBe(true);
    expect(setHasValues('weight_reps', { weightKg: 50, reps: 0 })).toBe(false);
  });
});
