/**
 * Home-screen widget (Android) — pure, tested. The app writes a small snapshot of today
 * (already translated text + numbers) to device storage; the widget, which runs without the
 * app's screens, only reads it. A snapshot from an earlier day shows today as empty.
 */
export const WIDGET_NAME = 'KubatToday';
export const WIDGET_STORAGE_KEY = 'kubat-widget';

export type WidgetLabels = {
  kcalLeft: string;
  kcalOver: string;
  protein: string;
  water: string;
  creatine: string;
  streak: string;
  openApp: string;
};

export type WidgetSnapshot = {
  date: string;
  kcal: number;
  kcalGoal: number;
  proteinG: number;
  proteinGoalG: number;
  waterMl: number;
  waterGoalMl: number;
  /** Already formatted for the user's unit, e.g. "1.5 / 2.5 l". */
  waterText: string;
  /** Same text for an empty day ("0 / 2.5 l"). */
  waterEmptyText: string;
  /** null = creatine not set up (hidden). */
  creatine: boolean | null;
  streak: number;
  dark: boolean;
  labels: WidgetLabels;
};

export type WidgetView = {
  kcalNumber: string;
  kcalCaption: string;
  over: boolean;
  kcalPct: number;
  protein: string;
  proteinPct: number;
  water: string;
  waterPct: number;
  creatine: string | null;
  creatineDone: boolean;
  streak: string;
};

const pct = (v: number, goal: number) => (goal > 0 ? Math.max(0, Math.min(1, v / goal)) : 0);
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** What the widget shows for `today` (an older snapshot = a new, empty day; the streak stays). */
export function widgetView(s: WidgetSnapshot, today: string): WidgetView {
  const fresh = s.date === today;
  const kcal = fresh ? s.kcal : 0;
  const protein = fresh ? s.proteinG : 0;
  const water = fresh ? s.waterMl : 0;
  const left = Math.round(s.kcalGoal - kcal);
  return {
    kcalNumber: group(Math.abs(left)),
    kcalCaption: left >= 0 ? s.labels.kcalLeft : s.labels.kcalOver,
    over: left < 0,
    kcalPct: pct(kcal, s.kcalGoal),
    protein: fill(s.labels.protein, { g: Math.round(protein), goal: Math.round(s.proteinGoalG) }),
    proteinPct: pct(protein, s.proteinGoalG),
    water: fill(s.labels.water, { amount: fresh ? s.waterText : s.waterEmptyText }),
    waterPct: pct(water, s.waterGoalMl),
    creatine: s.creatine === null ? null : s.labels.creatine,
    creatineDone: fresh && s.creatine === true,
    streak: fill(s.labels.streak, { n: s.streak }),
  };
}

/** Parse what was stored (null when missing or broken). */
export function readSnapshot(raw: string | null): WidgetSnapshot | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as WidgetSnapshot;
    return s && typeof s.date === 'string' && s.labels ? s : null;
  } catch {
    return null;
  }
}

/** Same content → no widget redraw needed. */
export const snapshotKey = (s: WidgetSnapshot) => JSON.stringify(s);
