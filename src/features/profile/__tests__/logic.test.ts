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
