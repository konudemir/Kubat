/**
 * Weekly check-in (pure, tested): one Monday–Sunday week of weight trend,
 * nutrition, training and habits, plus a few plain-language takeaways.
 * Partial days ("not a full day of eating") are left out of nutrition.
 */
import { emaTrend } from '@/features/tdee/logic';
import { addDays, dayRange, startOfWeek, toDay } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { cmp } from '@/lib/order';

export type CheckinInput = {
  weekStart: string;
  /** today, so a week in progress only counts the days so far */
  today: string;
  /** kcal + protein per day */
  intake: ReadonlyMap<string, { calories: number; protein_g: number }>;
  partialDays: ReadonlySet<string>;
  weights: readonly { date: string; weight_kg: number }[];
  workouts: readonly { started_at: string; total_volume_kg: number | string; pr_count: number; duration_seconds: number }[];
  waterByDay: ReadonlyMap<string, number>;
  creatineDays: ReadonlySet<string>;
  goals: { calories: number; protein_g: number; waterMl: number; workoutsPerWeek: number; onTarget: number };
  /** goal: lose / maintain / gain and target kg per week (signed; 0 for maintain) */
  goal: { kind: 'lose' | 'maintain' | 'gain' | null; kgPerWeek: number };
};

export type Checkin = {
  days: string[];
  daysElapsed: number;
  weight: { start: number | null; end: number | null; change: number | null; weighIns: number };
  nutrition: { loggedDays: number; avgCalories: number | null; avgProtein: number | null; daysOnTarget: number; calorieDiff: number | null };
  training: { workouts: number; goal: number; volumeKg: number; prs: number; minutes: number };
  habits: { waterAvgMl: number | null; waterGoalDays: number; creatineDays: number };
  insights: string[];
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Default week to review: last week until Wednesday, then the current one. */
export function defaultCheckinWeek(today: string): string {
  const dow = (new Date(`${today}T12:00:00`).getDay() + 6) % 7; // Mon = 0
  return dow <= 2 ? addDays(startOfWeek(today), -7) : startOfWeek(today);
}

/** Trend weight on a day: EMA of all weigh-ins up to and including it (null before the first). */
function trendOn(trend: { date: string; weight_kg: number }[], day: string): number | null {
  let v: number | null = null;
  for (const p of trend) {
    if (p.date > day) break;
    v = p.weight_kg;
  }
  return v;
}

export function buildCheckin(i: CheckinInput): Checkin {
  const days = dayRange(i.weekStart, addDays(i.weekStart, 6));
  const counted = days.filter((d) => d <= i.today);
  const end = counted[counted.length - 1] ?? i.weekStart;

  // weight: trend at the day before the week vs the last counted day
  const trend = emaTrend([...i.weights].sort((a, b) => cmp(a.date, b.date)));
  const startW = trendOn(trend, addDays(i.weekStart, -1)) ?? trendOn(trend, i.weekStart);
  const endW = trendOn(trend, end);
  const weighIns = i.weights.filter((w) => w.date >= i.weekStart && w.date <= end).length;
  const change = startW !== null && endW !== null && weighIns > 0 ? r1(endW - startW) : null;

  // nutrition (full days only)
  const full = counted.filter((d) => (i.intake.get(d)?.calories ?? 0) > 0 && !i.partialDays.has(d));
  const kcal = full.map((d) => i.intake.get(d)?.calories ?? 0);
  const prot = full.map((d) => i.intake.get(d)?.protein_g ?? 0);
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null);
  const avgCalories = avg(kcal);
  const onTarget = kcal.filter((k) => i.goals.calories > 0 && Math.abs(k - i.goals.calories) <= i.goals.calories * i.goals.onTarget).length;

  // training
  const inWeek = i.workouts.filter((w) => {
    const d = toDay(new Date(w.started_at));
    return d >= i.weekStart && d <= end;
  });
  const volumeKg = Math.round(inWeek.reduce((s, w) => s + (Number(w.total_volume_kg) || 0), 0));

  // habits
  const water = counted.map((d) => i.waterByDay.get(d) ?? 0).filter((ml) => ml > 0);
  const creatineDays = counted.filter((d) => i.creatineDays.has(d)).length;

  const out: Checkin = {
    days,
    daysElapsed: counted.length,
    weight: { start: startW, end: endW, change, weighIns },
    nutrition: { loggedDays: full.length, avgCalories, avgProtein: avg(prot), daysOnTarget: onTarget, calorieDiff: avgCalories === null ? null : avgCalories - i.goals.calories },
    training: { workouts: inWeek.length, goal: i.goals.workoutsPerWeek, volumeKg, prs: inWeek.reduce((s, w) => s + (w.pr_count || 0), 0), minutes: Math.round(inWeek.reduce((s, w) => s + (w.duration_seconds || 0), 0) / 60) },
    habits: { waterAvgMl: water.length ? Math.round(water.reduce((s, v) => s + v, 0) / water.length) : null, waterGoalDays: water.filter((ml) => ml >= i.goals.waterMl).length, creatineDays },
    insights: [],
  };
  out.insights = insights(out, i);
  return out;
}

const num = (v: number) => trimNumber(v, 1);
const signed = (v: number) => `${v > 0 ? '+' : ''}${num(v)}`;

function insights(c: Checkin, i: CheckinInput): string[] {
  const out: string[] = [];
  const n = c.daysElapsed;
  // logging consistency
  if (c.nutrition.loggedDays === 0) out.push(t('No full days of food logged — log every meal to get a real picture.'));
  else if (c.nutrition.loggedDays < n) out.push(t('You logged {n} of {total} days fully. Complete days make your maintenance estimate more accurate.', { n: c.nutrition.loggedDays, total: n }));
  else out.push(t('Every day logged ({n}/{n}). Great consistency.', { n }));
  // weight vs goal pace
  if (c.weight.change !== null && i.goal.kind) {
    const weekly = (c.weight.change * 7) / Math.max(1, n);
    const target = i.goal.kgPerWeek;
    if (i.goal.kind === 'maintain') {
      out.push(Math.abs(weekly) <= 0.25 ? t('Weight trend is steady, right where you want it.') : weekly > 0 ? t('Trend moved up {kg} kg this week; adjust calories a little if that continues.', { kg: num(Math.abs(r1(weekly))) }) : t('Trend moved down {kg} kg this week; adjust calories a little if that continues.', { kg: num(Math.abs(r1(weekly))) }));
    } else if (target !== 0) {
      const ratio = weekly / target;
      if (ratio >= 0.75 && ratio <= 1.5) out.push(t('Weight trend is on pace ({weekly} kg/week, goal {goal}).', { weekly: signed(r1(weekly)), goal: signed(target) }));
      else if (ratio < 0.75) out.push(t('Weight trend is slower than your goal ({weekly} kg vs {goal} kg a week). Give it another week before changing anything.', { weekly: signed(r1(weekly)), goal: signed(target) }));
      else out.push(target < 0 ? t('Weight trend is faster than planned ({weekly} kg/week). Consider eating a bit more.', { weekly: num(r1(weekly)) }) : t('Weight trend is faster than planned ({weekly} kg/week). Consider eating a bit less.', { weekly: num(r1(weekly)) }));
    }
  } else if (c.weight.weighIns < 3) {
    out.push(t('Weigh in more often (ideally daily) so the trend is reliable.'));
  }
  // protein
  if (c.nutrition.avgProtein !== null && i.goals.protein_g > 0) {
    const p = c.nutrition.avgProtein / i.goals.protein_g;
    if (p < 0.85) out.push(t('Protein averaged {avg} g, below your {goal} g goal.', { avg: c.nutrition.avgProtein, goal: i.goals.protein_g }));
  }
  // training
  if (c.training.workouts >= c.training.goal) out.push(c.training.prs ? tp(c.training.prs, '{w} workouts — weekly goal reached with {n} new PR.', '{w} workouts — weekly goal reached with {n} new PRs.', { w: c.training.workouts }) : t('{w} workouts — weekly goal reached.', { w: c.training.workouts }));
  else if (n >= 7) out.push(t('{n} of {goal} workouts this week.', { n: c.training.workouts, goal: c.training.goal }));
  return out.slice(0, 4);
}
