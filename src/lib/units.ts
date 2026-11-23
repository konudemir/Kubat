import { currentLang } from './i18n/lang';

/**
 * Unit conversion. RULE: data is ALWAYS stored metric (kg, meters, ml,
 * seconds). Convert only for display / input.
 */
export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';
export type WaterUnit = 'ml' | 'floz';

export type Units = {
  weight: WeightUnit;
  distance: DistanceUnit;
  water: WaterUnit;
};

export const KG_PER_LB = 0.45359237;
export const M_PER_MI = 1609.344;
export const ML_PER_FLOZ = 29.5735295625;

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;

/** Display value of a stored kg weight in the user's unit. */
export function weightToDisplay(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kgToLb(kg);
}
/** Stored kg from a value the user typed in their unit. */
export function weightFromDisplay(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : lbToKg(value);
}

export function distanceToDisplay(meters: number, unit: DistanceUnit): number {
  return unit === 'km' ? meters / 1000 : meters / M_PER_MI;
}
/** Stored meters from a distance the user typed in their unit. */
export function distanceFromDisplay(value: number, unit: DistanceUnit): number {
  return value * metersPerUnit(unit);
}
/** Meters in one display unit (1000 for km, 1609.344 for mi). */
export function metersPerUnit(unit: DistanceUnit): number {
  return unit === 'km' ? 1000 : M_PER_MI;
}

export function waterToDisplay(ml: number, unit: WaterUnit): number {
  return unit === 'ml' ? ml : ml / ML_PER_FLOZ;
}
export function waterFromDisplay(value: number, unit: WaterUnit): number {
  return unit === 'ml' ? value : value * ML_PER_FLOZ;
}

/** Decimal separator of the app language: "." (English) or "," (Turkish). */
const decimalSep = () => (currentLang() === 'tr' ? ',' : '.');

/** Round to at most `dp` decimals and drop trailing zeros: 62.50 -> "62.5" (Turkish "62,5"). */
export function trimNumber(n: number, dp = 1): string {
  if (!Number.isFinite(n)) return '0';
  const f = Math.pow(10, dp);
  const r = Math.round(n * f) / f;
  return String(r).replace('.', decimalSep());
}

/** toFixed with the app language's decimal separator (keeps trailing zeros: "82.0" / "82,0"). */
export function fixedNumber(n: number, dp = 1): string {
  return (Number.isFinite(n) ? n : 0).toFixed(dp).replace('.', decimalSep());
}

export function formatWeight(kg: number, unit: WeightUnit, dp = 1): string {
  return `${trimNumber(weightToDisplay(kg, unit), dp)} ${unit}`;
}
export function formatDistance(meters: number, unit: DistanceUnit, dp = 2): string {
  return `${distanceToDisplay(meters, unit).toFixed(dp).replace('.', decimalSep())} ${unit}`;
}
export function formatWater(ml: number, unit: WaterUnit): string {
  return unit === 'ml' ? `${Math.round(ml)} ml` : `${trimNumber(waterToDisplay(ml, unit), 1)} fl oz`;
}

const IMPERIAL_REGIONS = new Set(['US', 'LR', 'MM', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM']);

/** Default units from the device region (Turkey/EU -> metric, US -> imperial). */
export function defaultUnitsForRegion(region: string | null | undefined): Units {
  const r = (region ?? '').toUpperCase();
  if (IMPERIAL_REGIONS.has(r)) return { weight: 'lb', distance: 'mi', water: 'floz' };
  if (r === 'GB') return { weight: 'kg', distance: 'mi', water: 'ml' };
  return { weight: 'kg', distance: 'km', water: 'ml' };
}

/** Parse a user-typed decimal ("62,5" or "62.5"). Returns null if invalid. */
export function parseDecimal(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---- body lengths (measurements) -------------------------------------------
export type LengthUnit = 'cm' | 'in';
export const CM_PER_IN = 2.54;

/** Body measurements follow the weight unit: lb -> inches, kg -> cm. */
export function lengthUnitFor(weight: WeightUnit): LengthUnit {
  return weight === 'lb' ? 'in' : 'cm';
}
export function lengthToDisplay(cm: number, unit: LengthUnit): number {
  return unit === 'cm' ? cm : cm / CM_PER_IN;
}
export function lengthFromDisplay(value: number, unit: LengthUnit): number {
  return unit === 'cm' ? value : value * CM_PER_IN;
}
export function formatLength(cm: number, unit: LengthUnit, dp = 1): string {
  return `${trimNumber(lengthToDisplay(cm, unit), dp)} ${unit}`;
}

/** Grouped number for display: 4250 -> "4,250", 82.45 (dp 1) -> "82.5" (Turkish "4.250", "82,5"). */
export function groupNumber(n: number, dp = 0): string {
  if (!Number.isFinite(n)) return '0';
  const f = Math.pow(10, dp);
  const r = Math.round(n * f) / f;
  const [int, frac] = String(Math.abs(r)).split('.');
  const tr = currentLang() === 'tr';
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, tr ? '.' : ',');
  return `${r < 0 ? '-' : ''}${grouped}${frac ? `${tr ? ',' : '.'}${frac}` : ''}`;
}
