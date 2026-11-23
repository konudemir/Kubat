/**
 * Reminder planning (pure, tested). Instead of fixed repeating alarms, Kubat
 * schedules one-off notifications for the next few days and re-plans whenever
 * the app opens or something is logged, so a reminder is skipped when it is
 * no longer needed (already weighed in, creatine taken, water goal reached).
 */
import type { DailyReminder, ReminderAsk, WaterReminder } from '@/lib/settings';
import { WEIGH_IN_TIP_SHORT } from './copy';
import { t } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';

export const PLAN_DAYS = 3;
export const ID_PREFIX = 'kubat-rem-';
/** The old repeating weigh-in reminder (builds before 2026-11-22.6) — cancelled on sync. */
export const LEGACY_IDS = ['kubat-weigh-in-reminder'];

export type PlannedReminder = { id: string; at: Date; title: string; body: string; kind: 'weigh' | 'creatine' | 'water' };

export type ReminderInput = {
  now: Date;
  weigh: DailyReminder;
  creatine: DailyReminder;
  water: WaterReminder;
  weighedToday: boolean;
  creatineTakenToday: boolean;
  creatineDoseG: number | null;
  waterMlToday: number;
  waterGoalMl: number;
  /** "500 ml" style formatter for the water body text. */
  formatWater: (ml: number) => string;
  days?: number;
};

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (base: Date, dayOffset: number, h: number, m: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, h, m, 0, 0);

/** Water reminder times for one day (hours list), e.g. 9, 11, … 21. */
export function waterHours(w: WaterReminder): number[] {
  const step = Math.max(1, Math.round(w.everyHours));
  const out: number[] = [];
  for (let h = Math.max(0, w.startHour); h <= Math.min(23, w.endHour); h += step) out.push(h);
  return out;
}

export function planReminders(i: ReminderInput): PlannedReminder[] {
  const days = i.days ?? PLAN_DAYS;
  const out: PlannedReminder[] = [];
  for (let d = 0; d < days; d++) {
    if (i.weigh.enabled && !(d === 0 && i.weighedToday)) {
      const tv = at(i.now, d, i.weigh.hour, i.weigh.minute);
      out.push({ id: `${ID_PREFIX}weigh-${dayKey(tv)}`, at: tv, kind: 'weigh', title: t('Time to weigh in'), body: t(WEIGH_IN_TIP_SHORT) });
    }
    if (i.creatine.enabled && !(d === 0 && i.creatineTakenToday)) {
      const tv = at(i.now, d, i.creatine.hour, i.creatine.minute);
      out.push({ id: `${ID_PREFIX}creatine-${dayKey(tv)}`, at: tv, kind: 'creatine', title: t('Creatine'), body: i.creatineDoseG ? t('Take your {dose} g and tap it off in Kubat.', { dose: trimNumber(i.creatineDoseG, 1) }) : t('Take your creatine and tap it off in Kubat.') });
    }
    if (i.water.enabled && !(d === 0 && i.waterMlToday >= i.waterGoalMl)) {
      for (const h of waterHours(i.water)) {
        const tv = at(i.now, d, h, 0);
        const left = d === 0 ? Math.max(0, i.waterGoalMl - i.waterMlToday) : i.waterGoalMl;
        // today's ids carry the amount left, so logging water refreshes the text
        out.push({ id: `${ID_PREFIX}water-${dayKey(tv)}-${pad(h)}${d === 0 ? `-${Math.round(left)}` : ''}`, at: tv, kind: 'water', title: t('Drink some water'), body: d === 0 ? `${i.formatWater(left)} to go today.` : t('Stay on top of your water goal.') });
      }
    }
  }
  return out.filter((r) => r.at.getTime() > i.now.getTime() + 30_000).sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** What to cancel and what to add, given the currently scheduled ids. */
export function diffSchedule(scheduled: readonly string[], planned: readonly PlannedReminder[]): { cancel: string[]; add: PlannedReminder[] } {
  const want = new Set(planned.map((p) => p.id));
  const have = new Set(scheduled);
  return {
    cancel: scheduled.filter((id) => (id.startsWith(ID_PREFIX) || LEGACY_IDS.includes(id)) && !want.has(id)),
    add: planned.filter((p) => !have.has(p.id)),
  };
}

/** Offer the weigh-in reminder now? Never if declined for good or already on; again a week after "Not now". */
export function shouldOfferWeighReminder(ask: ReminderAsk, askedOn: string | null, enabled: boolean, today: string): boolean {
  if (enabled || ask === 'never' || ask === 'done') return false;
  if (ask === 'ask') return true;
  if (!askedOn) return true;
  const [y, m, d] = askedOn.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  const days = Math.round((new Date(ty, tm - 1, td).getTime() - new Date(y, m - 1, d).getTime()) / 86_400_000);
  return days >= 7;
}

/** "07:30" */
export function formatTime(hour: number, minute: number): string {
  return `${pad(hour)}:${pad(minute)}`;
}

/** Reminder times offered in the pickers: 05:00 – 23:00 every 30 minutes. */
export function reminderTimes(from = 5, to = 23): { hour: number; minute: number }[] {
  const out: { hour: number; minute: number }[] = [];
  for (let h = from; h <= to; h++) for (const m of [0, 30]) if (h < to || m === 0) out.push({ hour: h, minute: m });
  return out;
}
