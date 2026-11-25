/** Training percentages from an estimated 1RM (pure, tested). Epley, like the rest of the app. */

/** Round to the nearest loadable step (2.5 kg / 5 lb). */
export function roundTo(n: number, step: number): number {
  if (!(step > 0)) return n;
  return Math.round(n / step) * step;
}

/** Reps you can roughly do at `weight` with this 1RM (inverse Epley), 1–30. */
export function repsAt(oneRm: number, weight: number): number {
  if (!(oneRm > 0) || !(weight > 0)) return 0;
  if (weight >= oneRm) return 1;
  return Math.min(30, Math.max(1, Math.round(30 * (oneRm / weight - 1))));
}

export type PercentRow = { pct: number; weight: number; reps: number };

/** 100 % → 50 % in 5 % steps: weight (rounded to `step`) and estimated reps. */
export function percentTable(oneRm: number, step: number): PercentRow[] {
  if (!(oneRm > 0)) return [];
  const rows: PercentRow[] = [];
  for (let pct = 100; pct >= 50; pct -= 5) {
    const weight = roundTo((oneRm * pct) / 100, step);
    rows.push({ pct, weight, reps: pct === 100 ? 1 : repsAt(oneRm, (oneRm * pct) / 100) });
  }
  return rows;
}

/** Estimated best weight for 1–12 reps (rep-max table). */
export function repMaxTable(oneRm: number, step: number, maxReps = 12): { reps: number; weight: number }[] {
  if (!(oneRm > 0)) return [];
  return Array.from({ length: maxReps }, (_, i) => {
    const reps = i + 1;
    return { reps, weight: roundTo(reps === 1 ? oneRm : oneRm / (1 + reps / 30), step) };
  });
}
