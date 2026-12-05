import { exerciseMuscles, muscleWeightsFor } from '../lookup';
import { taxonomyFromWeights, weightsFromTaxonomy } from '../regions';
import { levelFor, periodDays, scoreMuscles, setCredit, stimulusFor, type StimulusSet } from '../stimulus';

const set = (exercise_id: string, over: Partial<StimulusSet> = {}): StimulusSet => ({ exercise_id, set_type: 'normal', done: true, performed_at: '2026-12-01T10:00:00', reps: 8, ...over });
const lib: Record<string, { primaryMuscles: string[]; secondaryMuscles: string[]; tracking?: string }> = {
  bench: { primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'triceps'] },
  custom: { primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'] },
  plank: { primaryMuscles: ['abdominals'], secondaryMuscles: [], tracking: 'duration' },
  run: { primaryMuscles: ['quadriceps'], secondaryMuscles: [], tracking: 'cardio' },
};
const lookup = (id: string) => exerciseMuscles(id, lib[id]);
const get = (r: ReturnType<typeof scoreMuscles>, m: string) => r.find((x) => x.muscle === m)!;

describe('muscle map scoring', () => {
  it('counts direct sets fully and helpers by their weight (bundled weights win)', () => {
    const r = scoreMuscles([set('Barbell_Bench_Press_-_Medium_Grip'), set('Barbell_Bench_Press_-_Medium_Grip')], lookup, 7);
    expect(get(r, 'chest').sets).toBe(2);
    expect(get(r, 'triceps').sets).toBe(1);
    expect(get(r, 'frontDelts').sets).toBe(1.2);
    expect(get(r, 'quads').sets).toBe(0);
    expect(get(r, 'chest').contributors).toEqual([{ exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', sets: 2 }]);
  });

  it('custom exercises spread over regions from their primary/secondary lists', () => {
    expect(muscleWeightsFor('custom', lib.custom)).toEqual({ biceps: 1, forearms: 0.5 });
    expect(weightsFromTaxonomy(['shoulders'], ['chest'])).toEqual({ frontDelts: 0.8, sideDelts: 0.8, rearDelts: 0.5, chest: 0.5, upperChest: 0.35 });
    expect(exerciseMuscles('unknown', undefined)).toBeUndefined();
  });

  it('warm-ups count 0, drop sets ½, holds from 30 s, cardio 30 min ≈ 1 set', () => {
    expect(setCredit(set('x', { set_type: 'warmup' }), 'weight_reps')).toBe(0);
    expect(setCredit(set('x', { set_type: 'drop' }), 'weight_reps')).toBe(0.5);
    expect(setCredit(set('x', { done: false }), 'weight_reps')).toBe(0);
    expect(setCredit(set('x', { reps: 0 }), 'weight_reps')).toBe(0);
    expect(setCredit(set('x', { duration_seconds: 15 }), 'duration')).toBe(0.5);
    expect(setCredit(set('x', { duration_seconds: 60 }), 'duration')).toBe(1);
    expect(setCredit(set('x', { duration_seconds: 1800 }), 'cardio')).toBe(1);
    expect(setCredit(set('x', { duration_seconds: 7200 }), 'cardio')).toBe(2);
    expect(setCredit(set('x', { duration_seconds: null, distance_m: 5000 }), 'cardio')).toBe(1);
  });

  it('averages per week, counts training days and assigns research-based levels', () => {
    const sets = [set('custom', { performed_at: '2026-11-03T10:00:00' }), ...Array.from({ length: 27 }, () => set('custom', { performed_at: '2026-11-20T10:00:00' }))];
    const b = get(scoreMuscles(sets, lookup, 28), 'biceps');
    expect(b.sets).toBe(28);
    expect(b.perWeek).toBe(7);
    expect(b.days).toBe(2);
    expect(b.frequency).toBe(0.5);
    expect(b.level).toBe(2);
    // Shorter than a week = judged as a week.
    expect(get(scoreMuscles([set('custom')], lookup, 2), 'biceps').perWeek).toBe(1);
  });

  it('levels: none / some / 4+ / 10–20 growth zone / above 20', () => {
    expect([0, 1, 4, 9.9, 10, 20, 20.5].map(levelFor)).toEqual([0, 1, 2, 2, 3, 3, 4]);
  });

  it('diminishing returns: 10 sets ≈ 75 %, 20 ≈ 94 %', () => {
    expect(stimulusFor(0)).toBe(0);
    expect(stimulusFor(10)).toBeCloseTo(0.75, 2);
    expect(stimulusFor(20)).toBeCloseTo(0.9375, 2);
  });

  it('periods', () => {
    expect([periodDays('week', 0), periodDays('month', 0), periodDays('year', 0)]).toEqual([7, 30, 365]);
    expect([periodDays('custom', 0), periodDays('custom', 45), periodDays('custom', 99999)]).toEqual([1, 45, 3650]);
  });

  it('taxonomy from weights: ≥ 0.75 primary, ≥ 0.3 secondary, strongest is primary when none qualify', () => {
    expect(taxonomyFromWeights({ chest: 1, upperChest: 0.6, frontDelts: 0.6, triceps: 0.5, abs: 0.2 })).toEqual({ primary: ['chest'], secondary: ['shoulders', 'triceps'] });
    expect(taxonomyFromWeights({ quads: 0.6, glutes: 0.5 })).toEqual({ primary: ['quadriceps'], secondary: ['glutes'] });
  });
});
