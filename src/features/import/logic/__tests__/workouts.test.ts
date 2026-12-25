import { ALL_BUILTIN_EXERCISES } from '@/features/workouts/data';
import { STRONG_NAMES } from '../strongNames';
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
    expect(r?.workouts[1].exercises[0].sets[0].weightKg).toBeCloseTo(45.359237, 5);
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

describe('other Strong layouts', () => {
  const kgkm = { weight: 'kg', distance: 'km' } as const;
  const sets = (csv: string, machine?: (n: string) => boolean) => parseWorkoutCsv(csv, kgkm, machine)!.workouts[0].exercises.map((e) => [e.name, ...e.sets.map((s) => [s.weightKg, s.reps, s.durationSec, s.distanceM])]);

  it('unit in the header, workout seconds, rest timer and note rows skipped', () => {
    const csv = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (kg);Reps;RPE;Distance (meters);Seconds;Notes;Workout Notes
"1";"2025-03-01 18:30:00";"Pull";"3600";"Seated Row (Cable)";"1";"60";"10";"";"";"0";"";""
"1";"2025-03-01 18:30:00";"Pull";"3600";"Seated Row (Cable)";"Rest Timer";"";"";"";"";"90";"";""
"1";"2025-03-01 18:30:00";"Pull";"3600";"Seated Row (Cable)";"Note";"";"";"";"";"";"slow";""
"1";"2025-03-01 18:30:00";"Pull";"3600";"Running";"1";"";"";"";"1500";"600";"";""`;
    expect(parseWorkoutCsv(csv, kgkm)!.workouts[0].durationSec).toBe(3600);
    expect(sets(csv)).toEqual([['Seated Row (Cable)', [60, 10, null, null]], ['Running', [0, 0, 600, 1500]]]);
    // numbers on the machine were pounds
    expect(sets(csv, (n) => n.includes('Cable'))[0][1]).toEqual([27.215542, 10, null, null]);
  });
  it('Weight Unit column wins over the picked unit', () => {
    const csv = `Date,Workout Name,Exercise Name,Set Order,Weight,Weight Unit,Reps,RPE,Distance,Distance Unit,Seconds,Notes,Workout Notes,Workout Duration
2025-03-01 18:30:00,"Push","Chest Press (Machine)",1,100,lbs,8,,2,mi,0,,,45m`;
    expect(parseWorkoutCsv(csv, kgkm)!.workouts[0].durationSec).toBe(2700);
    expect(sets(csv)).toEqual([['Chest Press (Machine)', [45.359237, 8, null, 3219]]]);
  });
  it('short names (Workout, Exercise, Set) with the set time in Duration (s)', () => {
    const csv = `Date,Workout,Workout Duration (s),Exercise,Set,Weight (lbs),Reps,Duration (s),Rest Timer (s),Exercise Notes
2026-03-01 18:30:00,Core,1800,Plank,1,,,60,90,`;
    expect(detectSource(csv)).toBe('strong');
    expect(parseWorkoutCsv(csv, kgkm)!.workouts[0].durationSec).toBe(1800);
    expect(sets(csv)).toEqual([['Plank', [0, 0, 60, null]]]);
  });
  it('new exercises get the equipment from their name', () => {
    const csv = STRONG.replace(/Plank/g, 'Glute Drive (Machine)');
    const rows = workoutImportRows(parseWorkoutCsv(csv, kgkm)!.workouts, 'u1', new Map(), '2026-01-01T00:00:00.000Z');
    expect(rows.exercises.map((e) => e.equipment)).toEqual(['barbell', 'machine', 'barbell']);
  });
  it('every Strong name points at a bundled exercise', () => {
    const ids = new Set(ALL_BUILTIN_EXERCISES.map((e) => e.id));
    expect(Object.values(STRONG_NAMES).filter((id) => !ids.has(id))).toEqual([]);
  });
});
