/**
 * Calories-burned calculator (pure, tested). A helper only: nothing here is
 * saved or feeds the app's targets / adaptive maintenance.
 *
 * Model
 * - Resting burn = Mifflin-St Jeor BMR (sex, age, height, weight), spread over 24 h.
 * - An activity of MET m for h hours costs (m − 1) × 1.05 kcal/kg/h ON TOP of resting
 *   (1 MET = 3.5 ml O₂/kg/min ≈ 1.05 kcal/kg/h). Using the person's own BMR for the
 *   resting part is the "corrected MET" idea from the Compendium of Physical Activities.
 * - Walking / running with a distance: ACSM equations (VO₂ = 3.5 + 0.1·v walk, 0.2·v run, v in m/min).
 * - Cycling with a distance: Compendium speed bands.
 * - With an average heart rate: Keytel et al. (2005) equation, which uses sex, age and weight.
 * - With calories from a watch / machine: that number is used as is (active or total).
 * - Steps: stride from height, distance at the chosen walking pace, ACSM walking cost.
 */
import { bmrMifflin } from '@/features/onboarding/logic/plan';
import { CUSTOM_ACTIVITY, findActivity, type Intensity, type SpeedKind } from './catalog';

export type BurnProfile = { sex: 'male' | 'female'; age: number; heightCm: number; weightKg: number };

export const KCAL_PER_KG_HOUR_PER_MET = 1.05;
/** ± share shown as the "likely range" (MET values vary ~20 % between people). */
export const RANGE_SHARE = 0.2;
/** Heart-rate formula is only meaningful in an exercise range. */
export const HR_MIN = 90;
export const HR_MAX = 200;

export type Entry = {
  /** unique key in the list */
  key: string;
  /** catalog id, or 'custom' */
  activityId: string;
  /** name typed by the user (custom activities) */
  customName?: string;
  minutes: number;
  intensity: Intensity;
  /** distance in meters (walk / run / cycle); when set, speed decides the effort */
  distanceM?: number | null;
  /** average speed in km/h, typed as a pace (walk / run) or a speed (cycle); used when no distance is given */
  speedKmh?: number | null;
  /** average heart rate (bpm); when set (90–200), the heart-rate formula is used */
  heartRate?: number | null;
  /** calories shown by a watch / machine; when set, they win over every formula */
  deviceKcal?: number | null;
  /** whether deviceKcal is only the active part (on top of resting) or the total */
  deviceKcalKind?: DeviceKcalKind;
  /** came from a logged workout */
  workoutId?: string;
  workoutName?: string;
};

export type DeviceKcalKind = 'active' | 'total';

export type EntryBurn = {
  met: number;
  net: number;
  gross: number;
  method: 'met' | 'speed' | 'hr' | 'device';
  speedKmh: number | null;
  /** Kubat's own estimate (net), also when the device number is used — for comparison */
  formulaNet: number;
};

/** Plausible average speeds (km/h); anything outside is ignored as a typo. */
export const SPEED_RANGE: Record<SpeedKind, [number, number]> = { walk: [1, 12], run: [4, 30], cycle: [3, 80] };
export const usableSpeed = (kind: SpeedKind, kmh: number | null | undefined): kmh is number => !!kmh && kmh >= SPEED_RANGE[kind][0] && kmh <= SPEED_RANGE[kind][1];

/** km/h from a pace of `secPer` seconds per `metersPer` (1000 = per km, 1609.344 = per mile). */
export const speedFromPace = (secPer: number, metersPer = 1000): number | null => (secPer > 0 ? metersPer / 1000 / (secPer / 3600) : null);
/** Seconds per `metersPer` from km/h. */
export const paceFromSpeed = (kmh: number, metersPer = 1000): number | null => (kmh > 0 ? (metersPer / 1000 / kmh) * 3600 : null);

/** Calories from a watch are believable up to ~30 kcal a minute. */
export const usableDeviceKcal = (kcal: number | null | undefined, minutes: number): kcal is number => !!kcal && kcal > 0 && kcal <= Math.max(1, minutes) * 30;

export const bmrFor = (p: BurnProfile) => bmrMifflin(p.sex, p.weightKg, p.heightCm, p.age);

/** MET from speed (km/h) for walking, running or cycling. */
export function metFromSpeed(kind: SpeedKind, kmh: number): number {
  const v = (kmh * 1000) / 60; // m/min
  if (kind === 'cycle') {
    if (kmh < 16) return 4.0;
    if (kmh < 19.3) return 6.8;
    if (kmh < 22.5) return 8.0;
    if (kmh < 25.7) return 10.0;
    if (kmh < 32.2) return 12.0;
    return 15.8;
  }
  // Above ~8 km/h people run even if they picked "walking".
  const running = kind === 'run' || kmh >= 8;
  const vo2 = running ? 3.5 + 0.2 * v : 3.5 + 0.1 * v;
  return vo2 / 3.5;
}

/** Keytel et al. 2005: gross kcal per minute from average heart rate. */
export function keytelKcalPerMin(p: BurnProfile, hr: number): number {
  const kj =
    p.sex === 'male'
      ? -55.0969 + 0.6309 * hr + 0.1988 * p.weightKg + 0.2017 * p.age
      : -20.4022 + 0.4472 * hr - 0.1263 * p.weightKg + 0.074 * p.age;
  return kj / 4.184;
}

export const usableHeartRate = (hr: number | null | undefined): hr is number => !!hr && hr >= HR_MIN && hr <= HR_MAX;

export function entryBurn(p: BurnProfile, e: Entry): EntryBurn {
  const a = e.activityId === CUSTOM_ACTIVITY.id ? CUSTOM_ACTIVITY : findActivity(e.activityId) ?? CUSTOM_ACTIVITY;
  const minutes = Math.max(0, e.minutes || 0);
  const hours = minutes / 60;
  const restPerMin = bmrFor(p) / 1440;
  let met = a.met[e.intensity];
  let method: EntryBurn['method'] = 'met';
  let speedKmh: number | null = null;
  if (a.speed && e.distanceM && e.distanceM > 0 && minutes > 0) {
    speedKmh = e.distanceM / 1000 / hours;
    met = metFromSpeed(a.speed, speedKmh);
    method = 'speed';
  } else if (a.speed && usableSpeed(a.speed, e.speedKmh)) {
    speedKmh = e.speedKmh;
    met = metFromSpeed(a.speed, speedKmh);
    method = 'speed';
  }
  let net = Math.max(0, met - 1) * KCAL_PER_KG_HOUR_PER_MET * p.weightKg * hours;
  if (usableHeartRate(e.heartRate) && minutes > 0) {
    const gross = Math.max(restPerMin, keytelKcalPerMin(p, e.heartRate)) * minutes;
    net = Math.max(0, gross - restPerMin * minutes);
    method = 'hr';
    met = gross / minutes / restPerMin;
  }
  const formulaNet = net;
  if (usableDeviceKcal(e.deviceKcal, minutes)) {
    net = e.deviceKcalKind === 'total' ? Math.max(0, e.deviceKcal - restPerMin * minutes) : e.deviceKcal;
    method = 'device';
  }
  return { met, net, gross: net + restPerMin * minutes, method, speedKmh, formulaNet };
}

/** Stride length (m) from height (a common estimate: 41.5 % of height for men, 41.3 % for women). */
export const strideM = (p: BurnProfile) => (p.heightCm * (p.sex === 'male' ? 0.415 : 0.413)) / 100;

export type StepPace = 'slow' | 'normal' | 'brisk';
export const STEP_PACE_KMH: Record<StepPace, number> = { slow: 3.2, normal: 4.8, brisk: 6.0 };

export type StepsBurn = { steps: number; distanceM: number; minutes: number; net: number };

export function stepsBurn(p: BurnProfile, steps: number, pace: StepPace): StepsBurn {
  const n = Math.max(0, Math.round(steps || 0));
  const distanceM = n * strideM(p);
  const kmh = STEP_PACE_KMH[pace];
  const minutes = (distanceM / 1000 / kmh) * 60;
  const met = metFromSpeed('walk', kmh);
  return { steps: n, distanceM, minutes, net: (met - 1) * KCAL_PER_KG_HOUR_PER_MET * p.weightKg * (minutes / 60) };
}

/** Steps a walk / run / hike entry most likely already put on the step counter. */
export function stepsInEntry(p: BurnProfile, e: Entry): number {
  const a = findActivity(e.activityId);
  if (!a?.stepsCounted) return 0;
  const hours = Math.max(0, e.minutes || 0) / 60;
  const kmh = e.distanceM && hours > 0 ? e.distanceM / 1000 / hours : a.speed && usableSpeed(a.speed, e.speedKmh) ? e.speedKmh : (a.typicalKmh?.[e.intensity] ?? 0);
  const meters = kmh * hours * 1000;
  // running strides are longer than walking ones
  const stride = strideM(p) * (kmh >= 8 ? 1.6 : 1);
  return stride > 0 ? Math.round(meters / stride) : 0;
}

export type BurnSummary = {
  bmr: number;
  stepsCounted: number;
  stepsOverlap: number;
  steps: StepsBurn;
  workouts: number;
  activities: number;
  active: number;
  low: number;
  high: number;
  digestion: number;
  day: number;
};

/** Everything together. Steps already covered by a walk/run entry are not counted twice. */
export function summarize(p: BurnProfile, stepsTyped: number, pace: StepPace, entries: readonly Entry[]): BurnSummary {
  const bmr = bmrFor(p);
  const overlap = entries.reduce((s, e) => s + stepsInEntry(p, e), 0);
  const typed = Math.max(0, Math.round(stepsTyped || 0));
  const counted = Math.max(0, typed - overlap);
  const steps = stepsBurn(p, counted, pace);
  let workouts = 0;
  let activities = 0;
  let measured = 0;
  for (const e of entries) {
    const eb = entryBurn(p, e);
    if (eb.method === 'device') measured += eb.net;
    if (e.workoutId) workouts += eb.net;
    else activities += eb.net;
  }
  const active = steps.net + workouts + activities;
  // Digesting food costs ~10 % of what you eat; at energy balance that is ~10 % of the day's burn.
  const digestion = (bmr + active) / 9;
  return {
    bmr,
    stepsCounted: counted,
    stepsOverlap: Math.min(typed, overlap),
    steps,
    workouts,
    activities,
    active,
    // a watch's number is used as is; only the formula parts get the ± range
    low: measured + (active - measured) * (1 - RANGE_SHARE),
    high: measured + (active - measured) * (1 + RANGE_SHARE),
    digestion,
    day: bmr + active + digestion,
  };
}

/** Effort of a logged strength workout from how dense it was (sets per minute). */
export function workoutIntensity(totalSets: number, durationSeconds: number): Intensity {
  const min = durationSeconds / 60;
  if (min <= 0) return 'moderate';
  const perMin = totalSets / min;
  if (perMin < 0.22) return 'light';
  if (perMin < 0.4) return 'moderate';
  return 'vigorous';
}

/** Pace in seconds per km (or per mile when perMeters = 1609.344). */
export function paceSecondsPer(distanceM: number, minutes: number, perMeters = 1000): number | null {
  if (!distanceM || !minutes) return null;
  return (minutes * 60) / (distanceM / perMeters);
}

/** Fall back to typical values for anything missing from the profile (marked as such in the UI). */
export const TYPICAL_PROFILE: BurnProfile = { sex: 'male', age: 30, heightCm: 175, weightKg: 75 };

export function clampProfile(p: BurnProfile): BurnProfile {
  const c = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) && v > 0 ? Math.min(hi, Math.max(lo, v)) : d);
  return {
    sex: p.sex,
    age: Math.round(c(p.age, 13, 100, TYPICAL_PROFILE.age)),
    heightCm: c(p.heightCm, 120, 230, TYPICAL_PROFILE.heightCm),
    weightKg: c(p.weightKg, 30, 300, TYPICAL_PROFILE.weightKg),
  };
}
