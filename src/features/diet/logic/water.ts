import { parseDecimal, waterFromDisplay, type WaterUnit } from '@/lib/units';

export const MAX_WATER_ML = 5000;

/** Quick-log sizes in ml for the user's unit: small glass, large glass, and extra chips for the custom sheet. */
export function waterPresets(unit: WaterUnit): { small: number; large: number; chips: number[] } {
  if (unit === 'floz') {
    const oz = (n: number) => Math.round(waterFromDisplay(n, 'floz'));
    return { small: oz(8), large: oz(16), chips: [oz(4), oz(12), oz(20), oz(32)] };
  }
  return { small: 250, large: 500, chips: [100, 330, 750, 1000] };
}

/** Typed amount in the user's unit -> ml (rounded), or null when empty / not a number / out of range. */
export function parseWaterInput(text: string, unit: WaterUnit): number | null {
  const n = parseDecimal(text);
  if (n === null || n <= 0) return null;
  const ml = Math.round(waterFromDisplay(n, unit));
  return ml >= 1 && ml <= MAX_WATER_ML ? ml : null;
}
