/** Speed → MET helpers (pure, tested via calc). Kept apart so strength.ts can use them without an import cycle. */
import type { SpeedKind } from './catalog';

export const KCAL_PER_KG_HOUR_PER_MET = 1.05;

/** Plausible average speeds (km/h); anything outside is ignored as a typo. */
export const SPEED_RANGE: Record<SpeedKind, [number, number]> = { walk: [1, 12], run: [4, 30], cycle: [3, 80] };
export const usableSpeed = (kind: SpeedKind, kmh: number | null | undefined): kmh is number => !!kmh && kmh >= SPEED_RANGE[kind][0] && kmh <= SPEED_RANGE[kind][1];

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
