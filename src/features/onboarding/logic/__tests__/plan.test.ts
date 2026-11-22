import { ageFromBirthYear, bmi, bmiCategory, bmrMifflin, computePlan, customizedFields, planFromBody, explainPlan, MIN_KCAL, projectedDate, waterGoalMl, type PlanInput } from '../plan';

const base: PlanInput = { sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'maintain', pace: 'steady' };

describe('bmrMifflin', () => {
  it('matches the published formula', () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(bmrMifflin('male', 80, 180, 30)).toBe(1780);
    // 10*60 + 6.25*165 - 5*28 - 161 = 1330.25
    expect(bmrMifflin('female', 60, 165, 28)).toBeCloseTo(1330.25);
  });
});

describe('ageFromBirthYear', () => {
  it('uses the current year', () => {
    expect(ageFromBirthYear(1995, new Date(2026, 10, 20))).toBe(31);
    expect(ageFromBirthYear(2030, new Date(2026, 0, 1))).toBe(0);
  });
});

describe('computePlan', () => {
  it('maintain = TDEE (BMR x activity), rounded to 10', () => {
    const p = computePlan(base);
    expect(p.tdee).toBe(Math.round(1780 * 1.55)); // 2759
    expect(p.calories).toBe(2760);
    expect(p.weeksToGoal).toBeNull();
    expect(p.capped).toBe(false);
  });

  it('macros: protein by weight, fat 25 %, rest carbs, adding up to the calories', () => {
    const p = computePlan(base);
    expect(p.protein_g).toBe(144); // 1.8 g/kg
    expect(p.fat_g).toBe(Math.round((2760 * 0.25) / 9));
    const kcal = p.protein_g * 4 + p.carbs_g * 4 + p.fat_g * 9;
    expect(Math.abs(kcal - p.calories)).toBeLessThanOrEqual(8);
  });

  it('lose steady = ~550 kcal deficit and projects weeks to goal', () => {
    const p = computePlan({ ...base, goal: 'lose', pace: 'steady', goalWeightKg: 75 });
    expect(p.calories).toBe(Math.round((2759 - 550) / 10) * 10);
    expect(p.kgPerWeek).toBeCloseTo(-0.5, 1);
    expect(p.weeksToGoal).toBe(10);
    expect(p.protein_g).toBe(176); // 2.2 g/kg
  });

  it('caps the deficit at 25 % of TDEE', () => {
    const p = computePlan({ ...base, activity: 'sedentary', goal: 'lose', pace: 'fast' });
    // TDEE 2136 -> max deficit 534 < wanted 825
    expect(p.capped).toBe(true);
    expect(p.tdee - p.calories).toBeLessThanOrEqual(Math.round(2136 * 0.25) + 5);
  });

  it('never goes below the floor for women / men', () => {
    const w = computePlan({ sex: 'female', age: 60, heightCm: 150, weightKg: 48, activity: 'sedentary', goal: 'lose', pace: 'fast' });
    expect(w.calories).toBe(MIN_KCAL.female);
    expect(w.capped).toBe(true);
    const m = computePlan({ sex: 'male', age: 70, heightCm: 158, weightKg: 52, activity: 'sedentary', goal: 'lose', pace: 'fast' });
    expect(m.calories).toBe(MIN_KCAL.male);
  });

  it('gain adds a capped surplus', () => {
    const p = computePlan({ ...base, goal: 'gain', pace: 'fast', goalWeightKg: 85 });
    expect(p.calories).toBeGreaterThan(p.tdee);
    expect(p.calories - p.tdee).toBeLessThanOrEqual(500);
    expect(p.weeksToGoal).toBeGreaterThan(0);
    expect(p.protein_g).toBe(160);
  });

  it('no projection when the goal weight is in the wrong direction', () => {
    expect(computePlan({ ...base, goal: 'lose', goalWeightKg: 90 }).weeksToGoal).toBeNull();
    expect(computePlan({ ...base, goal: 'gain', goalWeightKg: 70 }).weeksToGoal).toBeNull();
  });

  it('caps protein at 40 % of calories for very heavy bodies', () => {
    const p = computePlan({ sex: 'female', age: 40, heightCm: 160, weightKg: 160, activity: 'sedentary', goal: 'lose', pace: 'steady' });
    expect(p.protein_g * 4).toBeLessThanOrEqual(p.calories * 0.4 + 4);
    expect(p.carbs_g).toBeGreaterThanOrEqual(0);
  });
});

describe('water & dates', () => {
  it('water goal ~35 ml/kg within 2-4 l', () => {
    expect(waterGoalMl(80)).toBe(2750);
    expect(waterGoalMl(40)).toBe(2000);
    expect(waterGoalMl(150)).toBe(4000);
  });
  it('projects a date', () => {
    expect(projectedDate(2, new Date(2026, 0, 1))?.getDate()).toBe(15);
    expect(projectedDate(null)).toBeNull();
    expect(projectedDate(0)).toBeNull();
  });
  it('explains the plan in plain words', () => {
    const p = computePlan({ ...base, goal: 'lose', goalWeightKg: 75 });
    expect(explainPlan(p, 'lose', (kg) => `${kg} kg`)).toMatch(/under your daily burn of 2,759/);
    expect(explainPlan(computePlan(base), 'maintain', (kg) => `${kg} kg`)).toMatch(/steady/);
  });
});

describe('bmi', () => {
  it('computes kg/m² with one decimal', () => {
    expect(bmi(78, 178)).toBe(24.6);
    expect(bmi(0, 178)).toBe(0);
    expect(bmi(70, 0)).toBe(0);
  });
  it('maps WHO categories at the boundaries', () => {
    expect(bmiCategory(18.4)).toBe('under');
    expect(bmiCategory(18.5)).toBe('healthy');
    expect(bmiCategory(24.9)).toBe('healthy');
    expect(bmiCategory(25)).toBe('over');
    expect(bmiCategory(30)).toBe('obese');
  });
});

describe('planFromBody / customizedFields', () => {
  const body = { sex: 'male' as const, birthYear: 1996, heightCm: 180, goal: 'lose' as const, goalWeightKg: 75, pace: 'steady' as const, activity: 'moderate' as const };
  it('matches computePlan for the same answers', () => {
    const p = planFromBody(body, 80, new Date(2026, 5, 1));
    expect(p).toEqual(computePlan({ sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'lose', pace: 'steady', goalWeightKg: 75 }));
  });
  it('returns null when setup is incomplete', () => {
    expect(planFromBody({ ...body, sex: null }, 80)).toBeNull();
    expect(planFromBody(body, null)).toBeNull();
  });
  it('lists only fields that differ beyond rounding', () => {
    const rec = { calories: 2200, protein_g: 160, carbs_g: 240, fat_g: 61, waterMl: 2750 };
    expect(customizedFields({ calories: 2200, protein_g: 161, carbs_g: 240, fat_g: 61, waterMl: 2750 }, rec)).toEqual([]);
    expect(customizedFields({ calories: 2000, protein_g: 160, carbs_g: 240, fat_g: 70, waterMl: 3000 }, rec)).toEqual(['calories', 'fat_g', 'waterMl']);
  });
});

describe('tdeeOverride (adaptive maintenance)', () => {
  it('replaces BMR × activity and keeps the goal delta', () => {
    const p = computePlan({ sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'light', goal: 'lose', pace: 'steady', tdeeOverride: 2800 });
    expect(p.tdee).toBe(2800);
    // 0.5 kg/week = 550 kcal/day
    expect(p.calories).toBe(2250);
  });
  it('planFromBody passes it through', () => {
    const b = { sex: 'female' as const, birthYear: 1995, heightCm: 165, goal: 'maintain' as const, goalWeightKg: null, pace: null, activity: 'moderate' as const };
    expect(planFromBody(b, 60, new Date(2026, 0, 1), 2100)?.calories).toBe(2100);
    expect(planFromBody(b, 60, new Date(2026, 0, 1), null)?.tdee).not.toBe(2100);
  });
});
