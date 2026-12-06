/** Body section of the "Ask AI" report: weigh-ins and measurements (pure; tested through report.test.ts). */
import { startOfWeek } from '@/lib/dates';
import type { Units } from '@/lib/units';
import { fill, type ReportStrings } from './strings';

export type MeasureCol = 'waist_cm' | 'chest_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm' | 'neck_cm' | 'body_fat_pct';
const MEASURE_COLS: MeasureCol[] = ['waist_cm', 'chest_cm', 'hips_cm', 'arms_cm', 'thighs_cm', 'neck_cm', 'body_fat_pct'];

type Ctx = {
  S: ReportStrings;
  num: (n: number, dp?: number) => string;
  start: string;
  end: string;
  u: Pick<Units, 'weight'>;
  w: (kg: number) => string;
  wBare: (kg: number) => string;
  weight: boolean;
  measures: boolean;
};

export function bodyLines(
  i: { weights: readonly { date: string; weight_kg: number }[]; measurements: readonly ({ date: string } & Partial<Record<MeasureCol, number | null>>)[] },
  ctx: Ctx,
): string[] {
  const { S, num, start, end, u, w, wBare } = ctx;
  const inRange = (d: string) => d >= start && d <= end;
  const out: string[] = ['', `## ${S.body}`];
  if (ctx.weight) {
    const before = [...i.weights].filter((x) => x.date < start).sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (before) out.push(fill(S.weighBefore, { w: w(before.weight_kg), day: before.date }));
    const ws = i.weights.filter((x) => inRange(x.date)).sort((a, b) => a.date.localeCompare(b.date));
    if (!ws.length) out.push(S.noWeighIns);
    else if (ws.length <= 40) {
      out.push(S.weighIns);
      out.push(ws.map((x) => `${x.date}: ${wBare(x.weight_kg)}`).join('; '));
    } else {
      out.push(S.weeklyWeights);
      const weeks = new Map<string, number[]>();
      for (const x of ws) {
        const k = startOfWeek(x.date);
        weeks.set(k, [...(weeks.get(k) ?? []), x.weight_kg]);
      }
      out.push([...weeks.entries()].map(([k, v]) => `${fill(S.weekOf, { day: k })}: ${wBare(v.reduce((a, b) => a + b, 0) / v.length)}`).join('; '));
    }
  }
  if (ctx.measures) {
    const ms = i.measurements.filter((x) => inRange(x.date)).sort((a, b) => a.date.localeCompare(b.date));
    // the latest measurement before the period gives a baseline
    const mBefore = i.measurements.filter((x) => x.date < start).sort((a, b) => a.date.localeCompare(b.date)).pop();
    const rows = [...(mBefore ? [mBefore] : []), ...ms];
    const lines = rows
      .map((m) => {
        const vals = MEASURE_COLS.filter((k) => m[k] != null).map((k) =>
          k === 'body_fat_pct' ? `${S.measure[k]} ${num(Number(m[k]), 1)}%` : `${S.measure[k]} ${u.weight === 'lb' ? `${num(Number(m[k]) / 2.54, 1)} in` : `${num(Number(m[k]), 1)} cm`}`,
        );
        return vals.length ? `- ${m.date}: ${vals.join(', ')}` : '';
      })
      .filter(Boolean);
    if (lines.length) out.push(S.measurements, ...lines);
    if (!ms.length) out.push(S.noMeasurements);
  }

  return out;
}
