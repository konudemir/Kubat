import { profileToBody } from '../logic';

describe('profileToBody', () => {
  it('maps valid columns', () => {
    expect(profileToBody({ sex: 'female', birth_year: 1994, height_cm: 168.5, goal: 'lose', goal_weight_kg: 62, goal_pace: 'steady', activity_level: 'light' })).toEqual({
      sex: 'female',
      birthYear: 1994,
      heightCm: 168.5,
      goal: 'lose',
      goalWeightKg: 62,
      pace: 'steady',
      activity: 'light',
    });
  });
  it('turns unknown / missing values into null', () => {
    expect(profileToBody({ sex: 'x', birth_year: null, height_cm: null, goal: null, goal_weight_kg: null, goal_pace: 'turbo', activity_level: null })).toEqual({
      sex: null,
      birthYear: null,
      heightCm: null,
      goal: null,
      goalWeightKg: null,
      pace: null,
      activity: null,
    });
  });
});

describe('profile pull never undoes finished setup', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { profileToSettingsPatch } = require('../logic') as typeof import('../logic');
  const row = { display_name: '', onboarding_completed: false, weight_unit: 'kg', distance_unit: 'km', water_unit: 'ml', theme: 'light', calorie_target: 2000, protein_target_g: 150, carbs_target_g: 200, fat_target_g: 60, water_goal_ml: 2500, default_rest_seconds: 120 } as never;
  it('keeps onboardingDone when the server row lags behind', () => {
    expect(profileToSettingsPatch(row, { onboardingDone: true, name: 'Demir' } as never).onboardingDone).toBe(true);
    expect(profileToSettingsPatch(row, { onboardingDone: false, name: '' } as never).onboardingDone).toBe(false);
    expect(profileToSettingsPatch({ ...(row as object), onboarding_completed: true } as never, { onboardingDone: false, name: '' } as never).onboardingDone).toBe(true);
  });
});
