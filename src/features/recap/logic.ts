/** Month / year recap (pure, tested). Days are local 'YYYY-MM-DD'. */
import { isOnTarget, totalsByDay } from '@/features/diet/logic/totals';
import { emaTrend } from '@/features/tdee/logic';
import { addDays, toDay } from '@/lib/dates';

export type Period = { kind: 'month' | 'year'; year: number; month: number };

const pad = (n: number) => String(n).padStart(2, '0');

/** First and last day of the period. */
export function periodRange(p: Period): { start: string; end: string } {
  if (p.kind === 'year') return { start: `${p.year}-01-01`, end: `${p.year}-12-31` };
  const start = `${p.year}-${pad(p.month + 1)}-01`;
  const next = p.month === 11 ? `${p.year + 1}-01-01` : `${p.year}-${pad(p.month + 2)}-01`;
  return { start, end: addDays(next, -1) };
}

export function shiftPeriod(p: Period, by: number): Period {
  if (p.kind === 'year') return { ...p, year: p.year + by };
  const m = p.year * 12 + p.month + by;
  return { ...p, year: Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
}

export type RecapInput = {
  start: string;
  end: string;
  workouts: readonly { started_at: string; duration_seconds: number; total_volume_kg: number | string }[];
  sets: readonly { exercise_id: string; set_type: string; is_pr: boolean; performed_at: string }[];
  items: readonly { date: string; calories?: number; protein_g?: number; carbs_g?: number; fat_g?: number }[];
  water: readonly { date: string; amount_ml: number | string }[];
  weights: readonly { date: string; weight_kg: number }[];
  calorieGoal: number;
  tolerance: number;
  partial?: ReadonlySet<string>;
};

export type Recap = {
  workouts: number;
  trainingSec: number;
  volumeKg: number;
  workingSets: number;
  prs: number;
  /** most sets in the period */
  topExercise: { id: string; sets: number } | null;
  /** distinct days with a workout */
  trainingDays: number;
  loggedDays: number;
  avgKcal: number;
  avgProtein: number;
  daysOnTarget: number;
  avgWaterMl: number;
  weightStart: number | null;
  weightEnd: number | null;
  weightChange: number | null;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function buildRecap(i: RecapInput): Recap {
  const inRange = (d: string) => d >= i.start && d <= i.end;
  const ws = i.workouts.filter((w) => inRange(toDay(new Date(w.started_at))));
  const sets = i.sets.filter((s) => inRange(toDay(new Date(s.performed_at))) && s.set_type !== 'warmup');
  const perEx = new Map<string, number>();
  for (const s of sets) perEx.set(s.exercise_id, (perEx.get(s.exercise_id) ?? 0) + 1);
  const top = [...perEx.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  const byDay = totalsByDay(i.items.filter((x) => inRange(x.date)));
  const logged = [...byDay.entries()].filter(([d, m]) => m.calories > 0 && !i.partial?.has(d));
  const n = logged.length || 1;

  const waterByDay = new Map<string, number>();
  for (const w of i.water) if (inRange(w.date)) waterByDay.set(w.date, (waterByDay.get(w.date) ?? 0) + Number(w.amount_ml));

  // Trend weight (smoothed) at the first and last weigh-in of the period; the trend uses earlier weigh-ins too.
  const trend = emaTrend(i.weights.filter((w) => w.date <= i.end));
  const inPeriod = trend.filter((w) => inRange(w.date));
  const before = [...trend].reverse().find((w) => w.date < i.start);
  const first = before ?? inPeriod[0];
  const last = inPeriod[inPeriod.length - 1];

  return {
    workouts: ws.length,
    trainingSec: ws.reduce((s, w) => s + (w.duration_seconds || 0), 0),
    volumeKg: Math.round(ws.reduce((s, w) => s + (Number(w.total_volume_kg) || 0), 0)),
    workingSets: sets.length,
    prs: sets.filter((s) => s.is_pr).length,
    topExercise: top ? { id: top[0], sets: top[1] } : null,
    trainingDays: new Set(ws.map((w) => toDay(new Date(w.started_at)))).size,
    loggedDays: logged.length,
    avgKcal: Math.round(logged.reduce((s, [, m]) => s + m.calories, 0) / n),
    avgProtein: Math.round(logged.reduce((s, [, m]) => s + m.protein_g, 0) / n),
    daysOnTarget: logged.filter(([, m]) => isOnTarget(m.calories, i.calorieGoal, i.tolerance)).length,
    avgWaterMl: waterByDay.size ? Math.round([...waterByDay.values()].reduce((a, b) => a + b, 0) / waterByDay.size) : 0,
    weightStart: first && last ? first.weight_kg : null,
    weightEnd: last ? last.weight_kg : null,
    weightChange: first && last && first.date !== last.date ? r1(last.weight_kg - first.weight_kg) : null,
  };
}
