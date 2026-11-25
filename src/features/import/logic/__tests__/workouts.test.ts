import { detectSource, nameKey, parseDateTime, parseDurationText, parseWorkoutCsv, trackingOf, workoutImportRows } from '../workouts';

const STRONG = `Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;Notes;Workout Notes;RPE
2024-03-01 18:30:00;Push;1h 5m;Bench Press (Barbell);W;40;10;0;0;;;
2024-03-01 18:30:00;Push;1h 5m;Bench Press (Barbell);1;80;5;0;0;;;
2024-03-01 18:30:00;Push;1h 5m;Bench Press (Barbell);2;82,5;5;0;0;;;
2024-03-01 18:30:00;Push;1h 5m;Plank;1;0;0;0;60;;;
2024-03-01 18:30:00;Push;1h 5m;Rest Timer;1;0;0;0;0;;;
2024-03-03 09:00:00;Legs;45m;Squat (Barbell);1;100;5;0;0;;;`;

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Pull","26 Nov 2025, 18:03","26 Nov 2025, 19:00","","Lat Pulldown (Cable)","","","0","warmup","30","12","","",""
"Pull","26 Nov 2025, 18:03","26 Nov 2025, 19:00","","Lat Pulldown (Cable)","","","1","normal","60","10","","",""
"Pull","26 Nov 2025, 18:03","26 Nov 2025, 19:00","","Treadmill","","","0","normal","","","2.5","900",""`;

describe('workout CSV import', () => {
  it('detects the app', () => {
    expect(detectSource(STRONG)).toBe('strong');
    expect(detectSource(HEVY)).toBe('hevy');
    expect(detectSource('a,b\n1,2')).toBeNull();
  });
  it('dates and durations', () => {
    expect(parseDateTime('2024-03-01 18:30:00')?.getHours()).toBe(18);
    const h = parseDateTime('26 Nov 2025, 18:03');
    expect([h?.getFullYear(), h?.getMonth(), h?.getDate(), h?.getMinutes()]).toEqual([2025, 10, 26, 3]);
    expect(parseDateTime('nope')).toBeNull();
    expect(parseDurationText('1h 5m')).toBe(3900);
    expect(parseDurationText('45m')).toBe(2700);
    expect(parseDurationText('90')).toBe(90);
  });
  it('reads Strong (user units, set types, skips rest timers)', () => {
    const r = parseWorkoutCsv(STRONG, { weight: 'kg', distance: 'km' });
    expect(r?.source).toBe('strong');
    expect(r?.workouts.map((w) => [w.name, w.durationSec, w.exercises.length])).toEqual([
      ['Push', 3900, 2],
      ['Legs', 2700, 1],
    ]);
    const bench = r?.workouts[0].exercises[0];
    expect(bench?.sets.map((s) => [s.type, s.weightKg, s.reps])).toEqual([
      ['warmup', 40, 10],
      ['normal', 80, 5],
      ['normal', 82.5, 5],
    ]);
    expect(r?.workouts[0].exercises[1].sets[0].durationSec).toBe(60);
  });
  it('Strong in lb converts to kg', () => {
    const r = parseWorkoutCsv(STRONG, { weight: 'lb', distance: 'mi' });
    expect(r?.workouts[1].exercises[0].sets[0].weightKg).toBe(45.36);
  });
  it('reads Hevy (kg, km, duration from end time)', () => {
    const r = parseWorkoutCsv(HEVY, { weight: 'lb', distance: 'mi' });
    expect(r?.workouts).toHaveLength(1);
    const w = r!.workouts[0];
    expect(w.durationSec).toBe(57 * 60);
    expect(w.exercises[0].sets.map((s) => s.type)).toEqual(['warmup', 'normal']);
    expect(w.exercises[1].sets[0]).toMatchObject({ distanceM: 2500, durationSec: 900 });
  });
  it('name keys ignore order and brackets', () => {
    expect(nameKey('Bench Press (Barbell)')).toBe(nameKey('Barbell Bench Press'));
    expect(nameKey('Lat Pulldown (Cable)')).toBe('cable lat pulldown');
  });
  it('tracking from the sets', () => {
    expect(trackingOf([{ weightKg: 0, reps: 0, durationSec: 60, distanceM: null, type: 'normal' }])).toBe('duration');
    expect(trackingOf([{ weightKg: 0, reps: 10, durationSec: null, distanceM: null, type: 'normal' }])).toBe('bodyweight');
  });
  it('builds rows with stable ids, known exercises and new custom ones', () => {
    const parsed = parseWorkoutCsv(STRONG, { weight: 'kg', distance: 'km' })!;
    const known = new Map([[nameKey('Barbell Bench Press'), 'Barbell_Bench_Press']]);
    const a = workoutImportRows(parsed.workouts, 'u1', known, '2026-01-01T00:00:00.000Z');
    const b = workoutImportRows(parsed.workouts, 'u1', known, '2026-01-01T00:00:00.000Z');
    expect(a.workouts.map((w) => w.id)).toEqual(b.workouts.map((w) => w.id));
    expect(a.newExerciseNames).toEqual(['Plank', 'Squat (Barbell)']);
    expect(a.exercises.find((e) => e.name === 'Plank')?.tracking).toBe('duration');
    expect(a.sets.filter((s) => s.workout_id === a.workouts[0].id)[0].exercise_id).toBe('Barbell_Bench_Press');
    expect(a.workouts[0]).toMatchObject({ total_sets: 3, total_volume_kg: 812.5, duration_seconds: 3900 });
    expect(a.sets).toHaveLength(5);
  });
});
