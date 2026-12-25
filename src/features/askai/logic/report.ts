/**
 * "Ask AI about your progress" (pure, tested): turns the chosen period's
 * workouts, food, water and body data into one text for any AI chat. The AI is
 * told to confirm what it got and ask what the user wants to know.
 *
 * Detail shrinks with the length of the period (and again if the text is too
 * long): 2 = every meal's items and every set, 1 = meal names + sets per
 * exercise, 0 = daily totals + best set per exercise.
 */
import type { Lang } from '@/lib/i18n';
import { dayRange, fromDay, toDay } from '@/lib/dates';
import { KG_PER_LB, M_PER_MI, ML_PER_FLOZ, type Units } from '@/lib/units';
import { rangeDays, type Parts, type Range } from './range';
import { bodyLines, type MeasureCol } from './body';
import { creatineLines, fastingLines, type CreatineInput, type FastInput } from './extras';
import { fill, reportStrings, type ReportStrings } from './strings';
import { cmp } from '@/lib/order';

export type ReportTracking = 'weight_reps' | 'bodyweight' | 'duration' | 'cardio';

export type ReportInput = {
  lang: Lang;
  range: Range;
  /** Which parts to include. */
  parts: Parts;
  units: Pick<Units, 'weight' | 'distance' | 'water'>;
  /** Current year (for the age). */
  year: number;
  profile: {
    sex: 'male' | 'female' | null;
    birthYear: number | null;
    heightCm: number | null;
    goal: 'lose' | 'maintain' | 'gain' | null;
    goalWeightKg: number | null;
    activity: 'sedentary' | 'light' | 'moderate' | 'active' | null;
  };
  goals: { calories: number; protein_g: number; carbs_g: number; fat_g: number; waterMl: number; workoutsPerWeek: number; onTargetPct: number };
  workouts: readonly { id: string; name: string; started_at: string; duration_seconds: number; total_volume_kg: number | string; notes?: string | null }[];
  sets: readonly {
    workout_id: string;
    exercise_id: string;
    set_type: string;
    reps: number;
    weight_kg: number | string;
    duration_seconds?: number | null;
    distance_m?: number | string | null;
    is_pr: boolean;
    position: number;
    performed_at: string;
    workout_exercise_id?: string;
  }[];
  exerciseName: (id: string) => string;
  trackingOf: (id: string) => ReportTracking;
  /** Unit of an exercise's weights when it can differ from `units.weight`. */
  weightUnitOf?: (exerciseId: string) => 'kg' | 'lb';
  entries: readonly { id: string; date: string; title: string; logged_at?: string }[];
  items: readonly { meal_entry_id: string; date: string; name: string; amount: string; calories: number | string; protein_g: number | string; carbs_g: number | string; fat_g: number | string; position?: number }[];
  water: readonly { date: string; amount_ml: number | string }[];
  /** One weigh-in per day (dailyWeights), any dates. */
  weights: readonly { date: string; weight_kg: number }[];
  measurements: readonly ({ date: string } & Partial<Record<MeasureCol, number | null>>)[];
  /** Maintenance (TDEE) estimate: adaptive (± and days) or the setup formula. */
  maintenance?: { kcal: number; plusMinus?: number; days?: number } | null;
  creatine?: CreatineInput;
  fasts?: FastInput;
  /** Now (for a fast that is still running). */
  nowMs?: number;
  /** Days the user said were not full days of eating. */
  partial?: ReadonlySet<string>;
};


/** Above this the text gets less detailed (about 4–5k tokens). */
export const REPORT_MAX_CHARS = 16000;

export type Report = { text: string; level: 0 | 1 | 2; shortened: boolean };

export function startLevel(days: number): 0 | 1 | 2 {
  return days <= 7 ? 2 : days <= 31 ? 1 : 0;
}

export function buildProgressReport(i: ReportInput, maxChars = REPORT_MAX_CHARS): Report {
  const first = startLevel(rangeDays(i.range));
  for (let level = first; level >= 0; level--) {
    const text = render(i, level as 0 | 1 | 2, level < first);
    if (text.length <= maxChars || level === 0) return { text, level: level as 0 | 1 | 2, shortened: level < first };
  }
  /* istanbul ignore next */
  return { text: render(i, 0, true), level: 0, shortened: true };
}

// ---------- formatting ----------

function fmt(S: ReportStrings) {
  const num = (n: number, dp = 0) => {
    if (!Number.isFinite(n)) n = 0;
    const f = 10 ** dp;
    const r = Math.round(n * f) / f;
    const [int, frac] = Math.abs(r).toString().split('.');
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, S.group);
    return `${r < 0 ? '-' : ''}${grouped}${frac ? S.dec + frac : ''}`;
  };
  return { num };
}

function render(i: ReportInput, level: 0 | 1 | 2, shortened: boolean): string {
  const S = reportStrings(i.lang);
  const { num } = fmt(S);
  const M = S.mac;
  const u = i.units;
  const w = (kg: number, dp = 1) => `${num(u.weight === 'lb' ? kg / KG_PER_LB : kg, dp)} ${u.weight}`;
  const wBare = (kg: number, unit = u.weight) => num(unit === 'lb' ? kg / KG_PER_LB : kg, 1);
  const dist = (m: number) => `${num(u.distance === 'mi' ? m / M_PER_MI : m / 1000, 2)} ${u.distance}`;
  const water = (ml: number) => (u.water === 'floz' ? `${num(ml / ML_PER_FLOZ, 0)} fl oz` : ml >= 1000 ? `${num(ml / 1000, 2)} l` : `${num(ml)} ml`);
  const dayLabel = (d: string) => `${d} ${S.dow[fromDay(d).getDay()]}`;
  const clock = (iso: string) => {
    const dt = new Date(iso);
    return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  };
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

  const { start, end } = i.range;
  const days = rangeDays(i.range);
  const inRange = (d: string) => d >= start && d <= end;
  const period = days === 1 ? fill(S.oneDay, { day: dayLabel(start) }) : fill(S.period, { start, end, n: days });

  const out: string[] = [S.marker, '', ...S.intro.map((l) => fill(l, { period })), '', fill(S.units, { w: u.weight, d: u.distance, water: u.water === 'floz' ? 'fl oz' : 'ml / l' })];
  const on = i.parts;
  if (on.gym) out.push(S.legend);

  // About me
  const p = i.profile;
  const me: string[] = [];
  if (p.sex) me.push(S.sex[p.sex]);
  if (p.birthYear) me.push(fill(S.age, { n: i.year - p.birthYear }));
  if (p.heightCm) me.push(fill(S.height, { n: num(p.heightCm) }));
  if (p.goal) me.push(S.goal[p.goal]);
  if (p.goalWeightKg && p.goal !== 'maintain') me.push(fill(S.goalWeight, { w: w(p.goalWeightKg) }));
  if (p.activity) me.push(fill(S.activityLabel, { a: S.activity[p.activity] }));
  if (on.me && me.length) out.push('', `## ${S.aboutMe}`, me.join(', ') + '.');

  // ----- Training -----
  if (on.gym) {
    out.push('', `## ${S.gym}`, fill(S.gymGoal, { n: i.goals.workoutsPerWeek }));
    const ws = i.workouts.filter((x) => inRange(toDay(new Date(x.started_at)))).sort((a, b) => cmp(a.started_at, b.started_at));
    if (!ws.length) out.push(S.noWorkouts);
    else {
      const ids = new Set(ws.map((x) => x.id));
      const sets = i.sets.filter((s) => ids.has(s.workout_id));
      const working = sets.filter((s) => s.set_type !== 'warmup');
      const vol = ws.reduce((a, x) => a + (Number(x.total_volume_kg) || 0), 0);
      out.push(fill(S.gymSummary, { w: ws.length, sets: working.length, vol: w(vol, 0), prs: working.filter((s) => s.is_pr).length }));
      for (const x of ws) {
        const day = toDay(new Date(x.started_at));
        const mine = sets.filter((s) => s.workout_id === x.id);
        const prs = mine.filter((s) => s.is_pr).length;
        const head = fill(S.workoutLine, {
          when: `${dayLabel(day)} ${clock(x.started_at)}`,
          name: clean(x.name) || '-',
          min: Math.round((x.duration_seconds || 0) / 60),
          vol: w(Number(x.total_volume_kg) || 0, 0),
        });
        out.push('', `- ${head}${prs ? ` · ${fill(S.prs, { n: prs })}` : ''}`);
        if (level === 2 && x.notes?.trim()) out.push(`  ${fill(S.notes, { text: clean(x.notes) })}`);
        // exercises in the order they were done
        const groups = new Map<string, typeof mine>();
        for (const s of [...mine].sort((a, b) => cmp(a.performed_at, b.performed_at) || a.position - b.position)) {
          const key = s.workout_exercise_id ?? s.exercise_id;
          groups.set(key, [...(groups.get(key) ?? []), s]);
        }
        for (const g of groups.values()) {
          const id = g[0].exercise_id;
          const tr = i.trackingOf(id);
          const exUnit = i.weightUnitOf?.(id) ?? u.weight;
          const setText = (s: (typeof g)[number]) => {
            const kg = Number(s.weight_kg) || 0;
            const tag = s.set_type === 'warmup' ? ' (W)' : s.set_type === 'drop' ? ' (D)' : s.set_type === 'failure' ? ' (F)' : '';
            const pr = s.is_pr ? ' PR' : '';
            let v: string;
            if (tr === 'duration') v = mmss(s.duration_seconds ?? 0);
            else if (tr === 'cardio') v = [s.distance_m ? dist(Number(s.distance_m)) : '', s.duration_seconds ? mmss(s.duration_seconds) : ''].filter(Boolean).join(' / ') || '-';
            else if (tr === 'bodyweight') v = `${kg ? `${S.bw}+${wBare(kg, exUnit)}` : S.bw}×${s.reps}`;
            else v = `${wBare(kg, exUnit)}×${s.reps}`;
            return v + tag + pr;
          };
          // the unit is only spelled out when it differs from the report's
          const name = clean(i.exerciseName(id)) + (exUnit !== u.weight && g.some((s) => Number(s.weight_kg) > 0) ? ` (${exUnit})` : '');
          if (level >= 1) out.push(`  ${name}: ${g.map(setText).join(', ')}`);
          else {
            const work = g.filter((s) => s.set_type !== 'warmup');
            const best = [...(work.length ? work : g)].sort((a, b) => score(b, tr) - score(a, tr))[0];
            out.push(`  ${name}: ${fill(S.setsCount, { n: work.length })}, ${fill(S.best, { set: setText(best) })}`);
          }
        }
      }
    }
  }

  // ----- Nutrition -----
  if (on.food || on.water) {
    const g = i.goals;
    out.push('', `## ${on.food ? S.diet : S.waterTitle}`);
    if (on.food) out.push(fill(S.dietGoal, { kcal: num(g.calories), p: num(g.protein_g), c: num(g.carbs_g), f: num(g.fat_g) }));
    const mt = i.maintenance;
    if (on.food && mt)
      out.push(mt.days ? fill(S.maintenance, { kcal: num(mt.kcal), pm: num(mt.plusMinus ?? 0), n: mt.days }) : fill(S.maintenanceInitial, { kcal: num(mt.kcal) }));
    if (on.water) out.push(fill(S.waterGoal, { water: water(g.waterMl) }));
    const items = i.items.filter((x) => inRange(x.date));
    const waterBy = new Map<string, number>();
    for (const x of i.water) if (inRange(x.date)) waterBy.set(x.date, (waterBy.get(x.date) ?? 0) + (Number(x.amount_ml) || 0));
    const totals = new Map<string, { k: number; p: number; c: number; f: number }>();
    for (const x of items) {
      const tt = totals.get(x.date) ?? { k: 0, p: 0, c: 0, f: 0 };
      tt.k += Number(x.calories) || 0;
      tt.p += Number(x.protein_g) || 0;
      tt.c += Number(x.carbs_g) || 0;
      tt.f += Number(x.fat_g) || 0;
      totals.set(x.date, tt);
    }
    const logged = [...totals.entries()].filter(([d, tt]) => tt.k > 0 && !i.partial?.has(d));
    const hasFood = on.food && items.length > 0;
    const hasWater = on.water && waterBy.size > 0;
    if (on.food && !items.length) out.push(S.noFood);
    if (on.food && items.length) {
      const n = logged.length || 1;
      const avg = (k: 'k' | 'p' | 'c' | 'f') => num(logged.reduce((a, [, tt]) => a + tt[k], 0) / n);
      const tol = g.onTargetPct;
      const hit = logged.filter(([, tt]) => g.calories > 0 && Math.abs(tt.k - g.calories) <= (g.calories * tol) / 100).length;
      out.push(fill(S.dietSummary, { logged: logged.length, days, kcal: avg('k'), p: avg('p'), c: avg('c'), f: avg('f'), tol, on: hit }));
    }
    if (on.water && !waterBy.size) out.push(S.noWater);
    if (hasWater) {
      const total = [...waterBy.values()].reduce((a, b) => a + b, 0);
      out.push(fill(S.waterSummary, { n: waterBy.size, days, amount: water(total / waterBy.size) }));
    }
    if (hasFood || hasWater) {
      const entriesBy = new Map<string, (typeof i.entries)[number][]>();
      for (const e of i.entries) if (inRange(e.date)) entriesBy.set(e.date, [...(entriesBy.get(e.date) ?? []), e]);
      for (const d of dayRange(start, end)) {
        const tt = on.food ? totals.get(d) : undefined;
        const wa = on.water ? waterBy.get(d) : undefined;
        const parts: string[] = [];
        if (on.food) parts.push(tt && tt.k > 0 ? `${num(tt.k)} kcal, ${M.p} ${num(tt.p)} g, ${M.c} ${num(tt.c)} g, ${M.f} ${num(tt.f)} g` : S.dayNoFood);
        if (wa) parts.push(fill(S.water, { amount: water(wa) }));
        if (on.food && i.partial?.has(d)) parts.push(S.partial);
        // long periods (or water only): skip empty days entirely
        if ((level === 0 || !on.food) && !tt && !wa) continue;
        out.push(`- ${dayLabel(d)}: ${parts.join(' · ')}`);
        if (level === 0 || !on.food) continue;
        const es = (entriesBy.get(d) ?? []).sort((a, b) => cmp(a.logged_at ?? '', b.logged_at ?? ''));
        for (const e of es) {
          const its = items.filter((x) => x.meal_entry_id === e.id).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
          const k = its.reduce((a, x) => a + (Number(x.calories) || 0), 0);
          const time = e.logged_at ? `${clock(e.logged_at)} ` : '';
          if (level === 1) {
            out.push(`  ${time}${clean(e.title) || '-'} (${num(k)} kcal)`);
            continue;
          }
          const itemText = (x: (typeof its)[number]) =>
            `${clean(x.name)}${x.amount?.trim() ? ` ${clean(x.amount)}` : ''}: ${num(Number(x.calories) || 0)} kcal, ${M.p} ${num(Number(x.protein_g) || 0, 1)}, ${M.c} ${num(Number(x.carbs_g) || 0, 1)}, ${M.f} ${num(Number(x.fat_g) || 0, 1)}`;
          // one food named like the meal: a single line
          if (its.length === 1 && clean(its[0].name).toLowerCase() === clean(e.title).toLowerCase()) {
            out.push(`  ${time}${itemText(its[0])}`);
            continue;
          }
          const pr = its.reduce((a, x) => a + (Number(x.protein_g) || 0), 0);
          out.push(`  ${time}${clean(e.title) || '-'} (${num(k)} kcal, ${M.p} ${num(pr)} g)`);
          for (const x of its) out.push(`    · ${itemText(x)}`);
        }
      }
    }
  }

  // ----- Body -----
  const ctx = { S, num, start, end, days, detailed: level >= 1 };
  if (on.fasting) out.push(...fastingLines(i.fasts ?? [], i.nowMs ?? Date.now(), ctx));

  if (on.weight || on.body) out.push(...bodyLines(i, { ...ctx, u, w, wBare, weight: on.weight, measures: on.body }));

  if (on.creatine) out.push(...creatineLines(i.creatine ?? { setup: { usedBefore: null, frequency: null, doseG: null, since: null }, logs: [] }, ctx));

  if (shortened) out.push('', S.shortened);
  out.push('', S.end);
  return out.join('\n');
}

/** Rough "best set" score per tracking type. */
function score(s: { reps: number; weight_kg: number | string; duration_seconds?: number | null; distance_m?: number | string | null }, tr: ReportTracking): number {
  if (tr === 'duration') return s.duration_seconds ?? 0;
  if (tr === 'cardio') return Number(s.distance_m) || s.duration_seconds || 0;
  const kg = Number(s.weight_kg) || 0;
  return tr === 'bodyweight' ? kg * 100 + s.reps : kg * (1 + s.reps / 30);
}

