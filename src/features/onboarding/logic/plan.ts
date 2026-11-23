import { t } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';
/**
 * Onboarding plan math (pure, tested). All inputs metric.
 * BMR (Mifflin-St Jeor) -> TDEE (activity multiplier) -> calorie target from
 * goal + pace (deficit/surplus capped at safe limits, hard floors per sex)
 * -> protein by body weight, fat 25 % of calories, rest carbs.
 */
export type Sex = 'male' | 'female';
export type Goal = 'lose' | 'maintain' | 'gain';
export type Pace = 'slow' | 'steady' | 'fast';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active';

export const ACTIVITY_FACTOR: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
/** Target change in kg per week for each pace. */
export const PACE_KG_PER_WEEK: Record<Exclude<Goal, 'maintain'>, Record<Pace, number>> = {
  lose: { slow: 0.25, steady: 0.5, fast: 0.75 },
  gain: { slow: 0.15, steady: 0.25, fast: 0.4 },
};
export const KCAL_PER_KG = 7700;
export const MIN_KCAL: Record<Sex, number> = { female: 1200, male: 1500 };
/** Max deficit: 25 % of TDEE and never more than 1000 kcal/day. Max surplus: 15 % of TDEE and never more than 500. */
export const MAX_DEFICIT_RATIO = 0.25;
export const MAX_DEFICIT_KCAL = 1000;
export const MAX_SURPLUS_RATIO = 0.15;
export const MAX_SURPLUS_KCAL = 500;
export const PROTEIN_G_PER_KG: Record<Goal, number> = { lose: 2.2, maintain: 1.8, gain: 2.0 };
export const FAT_SHARE = 0.25;

export type PlanInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  pace: Pace;
  goalWeightKg?: number | null;
  /** Measured maintenance (adaptive TDEE estimate) — replaces BMR × activity when given. */
  tdeeOverride?: number | null;
};

export type Plan = {
  bmr: number;
  tdee: number;
  calories: number;
  /** calories - tdee (negative = deficit). */
  delta: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  waterMl: number;
  /** Expected change per week at the final calorie target (kg, signed). */
  kgPerWeek: number;
  /** Weeks to reach the goal weight (null when maintaining / no goal weight / wrong direction). */
  weeksToGoal: number | null;
  /** true if a safety cap or the calorie floor reduced the requested pace. */
  capped: boolean;
};

const round = (n: number, to = 1) => Math.round(n / to) * to;

export function ageFromBirthYear(birthYear: number, now: Date = new Date()): number {
  return Math.max(0, now.getFullYear() - birthYear);
}

export function bmrMifflin(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
}

/** Water goal: ~35 ml per kg, rounded to 250 ml, between 2 and 4 litres. */
export function waterGoalMl(weightKg: number): number {
  return Math.min(4000, Math.max(2000, round(weightKg * 35, 250)));
}

export function computePlan(i: PlanInput): Plan {
  const bmr = bmrMifflin(i.sex, i.weightKg, i.heightCm, i.age);
  const tdee = i.tdeeOverride && i.tdeeOverride > 0 ? i.tdeeOverride : bmr * ACTIVITY_FACTOR[i.activity];
  let delta = 0;
  let capped = false;
  if (i.goal !== 'maintain') {
    const wanted = (PACE_KG_PER_WEEK[i.goal][i.pace] * KCAL_PER_KG) / 7;
    const limit = i.goal === 'lose' ? Math.min(MAX_DEFICIT_KCAL, tdee * MAX_DEFICIT_RATIO) : Math.min(MAX_SURPLUS_KCAL, tdee * MAX_SURPLUS_RATIO);
    const applied = Math.min(wanted, limit);
    if (applied < wanted) capped = true;
    delta = i.goal === 'lose' ? -applied : applied;
  }
  let calories = round(tdee + delta, 10);
  const floor = MIN_KCAL[i.sex];
  if (calories < floor) {
    calories = floor;
    capped = capped || i.goal === 'lose';
  }
  delta = calories - tdee;

  let protein = round(i.weightKg * PROTEIN_G_PER_KG[i.goal]);
  // keep protein within 40 % of calories (very heavy bodies / low targets)
  protein = Math.min(protein, round((calories * 0.4) / 4));
  const fat = round((calories * FAT_SHARE) / 9);
  const carbs = Math.max(0, round((calories - protein * 4 - fat * 9) / 4));

  const kgPerWeek = Math.round(((delta * 7) / KCAL_PER_KG) * 100) / 100;
  let weeksToGoal: number | null = null;
  if (i.goal !== 'maintain' && i.goalWeightKg && kgPerWeek !== 0) {
    const diff = i.goalWeightKg - i.weightKg;
    if ((diff < 0 && kgPerWeek < 0) || (diff > 0 && kgPerWeek > 0)) weeksToGoal = Math.ceil(diff / kgPerWeek);
  }
  return { bmr: round(bmr), tdee: round(tdee), calories, delta: round(delta), protein_g: protein, carbs_g: carbs, fat_g: fat, waterMl: waterGoalMl(i.weightKg), kgPerWeek, weeksToGoal, capped };
}

/** Date the goal is reached (null if no projection). */
export function projectedDate(weeks: number | null, from: Date = new Date()): Date | null {
  if (weeks === null || !Number.isFinite(weeks) || weeks <= 0) return null;
  const d = new Date(from);
  d.setDate(d.getDate() + weeks * 7);
  return d;
}

/** Short plain-language explanation of the plan. */
export function explainPlan(p: Plan, goal: Goal, fmtWeight: (kg: number) => string): string {
  const maint = groupNumber(p.tdee);
  if (goal === 'maintain') return t('That’s about what your body burns in a day ({maint} kcal), so your weight stays steady.', { maint });
  const diff = groupNumber(Math.abs(p.delta));
  const rate = fmtWeight(Math.abs(p.kgPerWeek));
  if (goal === 'lose') return `${t('{diff} kcal under your daily burn of {maint} — about {rate} lighter each week', { diff, maint, rate })}${p.capped ? ` ${t('(kept at a safe pace)')}` : ''}.`;
  return `${t('{diff} kcal over your daily burn of {maint} — about {rate} gained each week, mostly muscle if you train', { diff, maint, rate })}${p.capped ? ` ${t('(kept at a lean pace)')}` : ''}.`;
}

export type BmiCategory = 'under' | 'healthy' | 'over' | 'obese';

/** Body-mass index (kg / m²), one decimal. 0 for invalid input. */
export function bmi(weightKg: number, heightCm: number): number {
  if (!(weightKg > 0) || !(heightCm > 0)) return 0;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** WHO adult categories: < 18.5 under, < 25 healthy, < 30 over, else obese. */
export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return 'under';
  if (value < 25) return 'healthy';
  if (value < 30) return 'over';
  return 'obese';
}

export type BodyAnswers = {
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  goal: Goal | null;
  goalWeightKg: number | null;
  pace: Pace | null;
  activity: Activity | null;
};

/**
 * The recommended plan for saved setup answers + current weight, or null when
 * setup wasn't completed (missing sex / birth year / height / weight).
 */
export function planFromBody(b: BodyAnswers, weightKg: number | null, now: Date = new Date(), tdeeOverride?: number | null): Plan | null {
  if (!b.sex || !b.birthYear || !b.heightCm || !weightKg) return null;
  return computePlan({
    sex: b.sex,
    age: ageFromBirthYear(b.birthYear, now),
    heightCm: b.heightCm,
    weightKg,
    activity: b.activity ?? 'light',
    goal: b.goal ?? 'maintain',
    pace: b.pace ?? 'steady',
    goalWeightKg: b.goalWeightKg,
    tdeeOverride,
  });
}

/** Which targets differ from the recommendation (1 kcal / 1 g / 50 ml tolerance for rounding). */
export function customizedFields(
  targets: { calories: number; protein_g: number; carbs_g: number; fat_g: number; waterMl: number },
  rec: Pick<Plan, 'calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'waterMl'>,
): ('calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'waterMl')[] {
  const out: ('calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'waterMl')[] = [];
  if (Math.abs(targets.calories - rec.calories) > 1) out.push('calories');
  if (Math.abs(targets.protein_g - rec.protein_g) > 1) out.push('protein_g');
  if (Math.abs(targets.carbs_g - rec.carbs_g) > 1) out.push('carbs_g');
  if (Math.abs(targets.fat_g - rec.fat_g) > 1) out.push('fat_g');
  if (Math.abs(targets.waterMl - rec.waterMl) > 50) out.push('waterMl');
  return out;
}
