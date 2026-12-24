/** Creatine and fasting sections of the "Ask AI" report (pure; tested through report.test.ts). */
import { dayRange, toDay } from '@/lib/dates';
import { fill, type ReportStrings } from './strings';
import { cmp } from '@/lib/order';

export type CreatineInput = {
  setup: { usedBefore: boolean | null; frequency: 'daily' | 'most_days' | 'sometimes' | null; doseG: number | null; since: string | null };
  logs: readonly { date: string; dose_g?: number | null }[];
};

export type FastInput = readonly { started_at: string; ended_at: string | null; target_hours: number }[];

type Ctx = { S: ReportStrings; num: (n: number, dp?: number) => string; start: string; end: string; days: number; detailed: boolean };

export function creatineLines(c: CreatineInput, x: Ctx): string[] {
  const { S, num } = x;
  const out = ['', `## ${S.creatine}`];
  const set: string[] = [];
  if (c.setup.doseG) set.push(fill(S.creatineDose, { g: num(c.setup.doseG, 1) }));
  if (c.setup.frequency) set.push(S.creatineFreq[c.setup.frequency]);
  if (c.setup.since) set.push(fill(S.creatineSince, { day: c.setup.since }));
  if (c.setup.usedBefore !== null) set.push(c.setup.usedBefore ? S.creatineUsedBefore : S.creatineNew);
  if (set.length) out.push(fill(S.creatineSetup, { parts: set.join(', ') }));
  const taken = new Set(c.logs.filter((l) => l.date >= x.start && l.date <= x.end).map((l) => l.date));
  if (!taken.size) out.push(S.noCreatine);
  else {
    out.push(fill(S.creatineTaken, { n: taken.size, days: x.days }));
    if (x.detailed) out.push(fill(S.creatineDays, { list: dayRange(x.start, x.end).filter((d) => taken.has(d)).join(', ') }));
  }
  if (taken.size || c.setup.since) out.push(S.creatineNote);
  return out;
}

export function fastingLines(fasts: FastInput, nowMs: number, x: Ctx): string[] {
  const { S, num } = x;
  const out = ['', `## ${S.fasting}`];
  const when = (iso: string) => {
    const d = new Date(iso);
    return `${toDay(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const list = fasts.filter((f) => {
    const d = toDay(new Date(f.started_at));
    return d >= x.start && d <= x.end;
  }).sort((a, b) => cmp(a.started_at, b.started_at));
  if (!list.length) return [...out, S.noFasts];
  const hours = (f: FastInput[number]) => ((f.ended_at ? new Date(f.ended_at).getTime() : nowMs) - new Date(f.started_at).getTime()) / 3_600_000;
  const done = list.filter((f) => f.ended_at);
  const reached = done.filter((f) => hours(f) >= f.target_hours).length;
  const avg = done.length ? done.reduce((a, f) => a + hours(f), 0) / done.length : 0;
  out.push(fill(S.fastSummary, { n: done.length, avg: num(avg, 1), r: reached }));
  if (!x.detailed) return out;
  for (const f of list) {
    const h = num(Math.max(0, hours(f)), 1);
    if (!f.ended_at) out.push(fill(S.fastRunning, { start: when(f.started_at), h, goal: f.target_hours }));
    else out.push(fill(S.fastLine, { start: when(f.started_at), end: when(f.ended_at), h, goal: f.target_hours, reached: hours(f) >= f.target_hours ? S.fastReached : '' }));
  }
  return out;
}
