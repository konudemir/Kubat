import { buildMarkers, dietStatus, monthSummary } from '@/features/calendar/logic/calendar';
import { weeklySummary } from '@/features/diet/logic/totals';
import { nutritionSummary } from '@/features/progress/logic/aggregate';
import {
  totalWorkoutGoal,
  defaultWaterButtons,
  goalsFromSettings,
  macroKcal,
  macroPercents,
  macrosOutOfSync,
  recommendedWorkoutsPerWeek,
  toGoalWeight,
  weekProgress,
  type GoalSettings,
} from '../logic';
import { fitMacros } from '../macroPlan';

/** No locks, no percentages: every macro scales alike. */
const rescaleMacros = (m: GoalSettings['targets'], kcal: number) => fitMacros(m, kcal, { locked: [], split: null });

const base: GoalSettings = {
  targets: { calories: 2000, protein_g: 150, carbs_g: 200, fat_g: 67 },
  waterGoalMl: 2500,
  workoutsPerWeek: 4,
  onTargetPct: 10,
  waterPresetsMl: null,
  units: { water: 'ml' },
};

describe('macro maths', () => {
  it('macro calories use 4/4/9', () => expect(macroKcal({ protein_g: 150, carbs_g: 200, fat_g: 67 })).toBe(2003));
  it('percent of the calorie goal per macro', () => expect(macroPercents(base.targets)).toEqual({ protein: 30, carbs: 40, fat: 30 }));
  it('percents fall back to the macro sum when calories are 0', () => {
    expect(macroPercents({ calories: 0, protein_g: 100, carbs_g: 100, fat_g: 0 })).toEqual({ protein: 50, carbs: 50, fat: 0 });
  });
});

describe('rescaleMacros', () => {
  it('keeps the split when calories change', () => {
    const r = rescaleMacros(base.targets, 2500);
    expect(r).toEqual({ calories: 2500, protein_g: 187, carbs_g: 250, fat_g: 84 });
    const before = macroPercents(base.targets);
    const after = macroPercents(r);
    expect(Math.abs(after.protein - before.protein)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.carbs - before.carbs)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.fat - before.fat)).toBeLessThanOrEqual(1);
  });
  it('rescaled macros add up to the new goal (within rounding)', () => {
    for (const kcal of [1200, 1850, 3100]) expect(Math.abs(macroKcal(rescaleMacros(base.targets, kcal)) - kcal)).toBeLessThan(15);
  });
  it('scales down too', () => expect(rescaleMacros(base.targets, 1000)).toEqual({ calories: 1000, protein_g: 75, carbs_g: 100, fat_g: 33 }));
  it('no macros → only calories change', () => {
    expect(rescaleMacros({ calories: 2000, protein_g: 0, carbs_g: 0, fat_g: 0 }, 1800)).toEqual({ calories: 1800, protein_g: 0, carbs_g: 0, fat_g: 0 });
  });
  it('detects when macros no longer match the goal', () => {
    expect(macrosOutOfSync(base.targets)).toBe(false);
    expect(macrosOutOfSync({ ...base.targets, calories: 2500 })).toBe(true);
  });
});

describe('goalsFromSettings', () => {
  it('maps every target the app reads', () => {
    const g = goalsFromSettings(base);
    expect(g).toEqual({ calories: 2000, protein_g: 150, carbs_g: 200, fat_g: 67, waterMl: 2500, workoutsPerWeek: 4, splitCore: false, coreWorkoutsPerWeek: 2, onTarget: 0.1, waterSmallMl: 250, waterLargeMl: 500 });
  });
  it('uses custom water buttons when set', () => {
    const g = goalsFromSettings({ ...base, waterPresetsMl: { small: 330, large: 750 } });
    expect([g.waterSmallMl, g.waterLargeMl]).toEqual([330, 750]);
  });
  it('default water buttons follow the unit', () => {
    expect(defaultWaterButtons('ml')).toEqual({ small: 250, large: 500 });
    expect(defaultWaterButtons('floz')).toEqual({ small: 237, large: 473 });
  });
  it('clamps the on-target range to 1–50 %', () => {
    expect(goalsFromSettings({ ...base, onTargetPct: 0 }).onTarget).toBe(0.01);
    expect(goalsFromSettings({ ...base, onTargetPct: 90 }).onTarget).toBe(0.5);
  });
});

describe('goals drive rings, calendar and on-target checks', () => {
  const kcalByDay = new Map([
    ['2026-11-16', 2150],
    ['2026-11-17', 2350],
    ['2026-11-18', 1700],
  ]);
  const input = { workouts: [], kcalByDay, weighInDays: [], measurementDays: [], calorieTarget: 2000 };

  it('calendar marker uses the goal and its on-target range', () => {
    expect(dietStatus(2150, 2000, 0.1)).toBe('on');
    expect(dietStatus(2150, 2000, 0.05)).toBe('off');
    expect(dietStatus(2150, 2200, 0.05)).toBe('on');
  });

  it('a wider range turns more calendar days green', () => {
    const narrow = buildMarkers({ ...input, tolerance: 0.1 });
    const wide = buildMarkers({ ...input, tolerance: 0.2 });
    expect(['2026-11-16', '2026-11-17', '2026-11-18'].map((d) => narrow.get(d)?.diet)).toEqual(['on', 'off', 'off']);
    expect(['2026-11-16', '2026-11-17', '2026-11-18'].map((d) => wide.get(d)?.diet)).toEqual(['on', 'on', 'on']);
  });

  it('month summary, weekly summary and Progress count on-target days with the same goal', () => {
    const goals = goalsFromSettings({ ...base, onTargetPct: 15 });
    expect(monthSummary({ ...input, calorieTarget: goals.calories, tolerance: goals.onTarget, weights: [] }, '2026-11-01', '2026-11-30').daysOnTarget).toBe(2);
    const byDay = new Map([...kcalByDay].map(([d, k]) => [d, { calories: k, protein_g: 0, carbs_g: 0, fat_g: 0 }]));
    expect(weeklySummary(byDay, [...kcalByDay.keys()], goals.calories, goals.onTarget).daysOnTarget).toBe(2);
    expect(nutritionSummary(byDay, '2026-11-16', '2026-11-18', goals.calories, goals.onTarget).daysOnTarget).toBe(2);
  });

  it('weekly workout goal progress', () => {
    expect(weekProgress(2, 4)).toEqual({ count: 2, goal: 4, pct: 0.5, done: false });
    expect(weekProgress(5, 4)).toEqual({ count: 5, goal: 4, pct: 1, done: true });
    expect(weekProgress(0, 0).goal).toBe(1);
  });

  it('distance to goal weight', () => {
    expect(toGoalWeight(82.4, 78)).toBe(4.4);
    expect(toGoalWeight(76, 78)).toBe(2);
    expect(toGoalWeight(80, null)).toBeNull();
    expect(toGoalWeight(null, 78)).toBeNull();
  });

  it('recommended workouts per week', () => {
    expect(recommendedWorkoutsPerWeek('gain')).toBe(4);
    expect(recommendedWorkoutsPerWeek('lose')).toBe(3);
    expect(recommendedWorkoutsPerWeek(null)).toBe(3);
  });

  it('core workouts: one combined goal unless split; split = gym + core', () => {
    const base = { targets: { calories: 2000, protein_g: 150, carbs_g: 200, fat_g: 67 }, waterGoalMl: 2500, workoutsPerWeek: 3, onTargetPct: 10, waterPresetsMl: null, units: { water: 'ml' as const } };
    const off = goalsFromSettings(base);
    expect([off.splitCore, off.coreWorkoutsPerWeek, totalWorkoutGoal(off)]).toEqual([false, 2, 3]);
    const on = goalsFromSettings({ ...base, splitCore: true, coreWorkoutsPerWeek: 20 });
    expect([on.splitCore, on.coreWorkoutsPerWeek, totalWorkoutGoal(on)]).toEqual([true, 14, 17]);
  });
});
