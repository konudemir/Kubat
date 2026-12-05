/**
 * The muscle regions drawn on the 3D body and scored by the muscle map (pure).
 * Finer than the library's 17 filter muscles (data/taxonomy.ts): the chest is split
 * into its clavicular (upper) and sternal heads, the deltoid into its three heads,
 * and the abs into rectus abdominis + obliques — the splits that exercise choice
 * really changes (incline vs flat press, raises vs presses, crunches vs rotations).
 */
import { tk } from '@/lib/i18n';

export const BODY_MUSCLES = [
  'upperChest',
  'chest',
  'frontDelts',
  'sideDelts',
  'rearDelts',
  'biceps',
  'triceps',
  'forearms',
  'traps',
  'midBack',
  'lats',
  'lowerBack',
  'abs',
  'obliques',
  'glutes',
  'abductors',
  'adductors',
  'quads',
  'hamstrings',
  'calves',
  'neck',
] as const;

export type BodyMuscle = (typeof BODY_MUSCLES)[number];

/** English names (translate with t() where shown). */
export const BODY_MUSCLE_NAMES: Record<BodyMuscle, string> = {
  upperChest: tk('Upper chest'),
  chest: tk('Chest'),
  frontDelts: tk('Front delts'),
  sideDelts: tk('Side delts'),
  rearDelts: tk('Rear delts'),
  biceps: tk('Biceps'),
  triceps: tk('Triceps'),
  forearms: tk('Forearms'),
  traps: tk('Traps'),
  midBack: tk('Middle back'),
  lats: tk('Lats'),
  lowerBack: tk('Lower back'),
  abs: tk('Abs'),
  obliques: tk('Obliques'),
  glutes: tk('Glutes'),
  abductors: tk('Outer hips'),
  adductors: tk('Inner thighs'),
  quads: tk('Quads'),
  hamstrings: tk('Hamstrings'),
  calves: tk('Calves'),
  neck: tk('Neck'),
};

/** Per-exercise weights: 1 = prime mover (a direct set), 0.5 = major synergist, less = smaller helper. */
export type MuscleWeights = Partial<Record<BodyMuscle, number>>;

/**
 * How a library muscle (taxonomy key) spreads over the body regions when an
 * exercise has no hand-made weights (custom exercises): the share each region
 * typically takes of a set that trains that muscle.
 */
export const TAXONOMY_TO_BODY: Record<string, MuscleWeights> = {
  chest: { chest: 1, upperChest: 0.7 },
  shoulders: { frontDelts: 0.8, sideDelts: 0.8, rearDelts: 0.5 },
  triceps: { triceps: 1 },
  biceps: { biceps: 1 },
  forearms: { forearms: 1 },
  lats: { lats: 1 },
  'middle back': { midBack: 1, rearDelts: 0.3 },
  'lower back': { lowerBack: 1 },
  traps: { traps: 1 },
  abdominals: { abs: 1, obliques: 0.5 },
  quadriceps: { quads: 1 },
  hamstrings: { hamstrings: 1 },
  glutes: { glutes: 1 },
  calves: { calves: 1 },
  adductors: { adductors: 1 },
  abductors: { abductors: 1 },
  neck: { neck: 1 },
};

/**
 * Fallback weights from primary/secondary lists: primary muscles count as a
 * direct set (1), secondary ones as an indirect set (0.5) — the "fractional"
 * counting that best predicted growth in Pelland et al. (2024/2025) meta-regressions.
 */
export function weightsFromTaxonomy(primary: readonly string[], secondary: readonly string[]): MuscleWeights {
  const out: MuscleWeights = {};
  const add = (list: readonly string[], scale: number) => {
    for (const m of list) {
      for (const [k, v] of Object.entries(TAXONOMY_TO_BODY[m] ?? {}) as [BodyMuscle, number][]) {
        out[k] = Math.max(out[k] ?? 0, Math.round(v * scale * 100) / 100);
      }
    }
  };
  add(secondary, 0.5);
  add(primary, 1);
  return out;
}

/** Library muscle (taxonomy key) a body region belongs to — keeps both views consistent. */
export const BODY_TO_TAXONOMY: Record<BodyMuscle, string> = {
  upperChest: 'chest',
  chest: 'chest',
  frontDelts: 'shoulders',
  sideDelts: 'shoulders',
  rearDelts: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  traps: 'traps',
  midBack: 'middle back',
  lats: 'lats',
  lowerBack: 'lower back',
  abs: 'abdominals',
  obliques: 'abdominals',
  glutes: 'glutes',
  abductors: 'abductors',
  adductors: 'adductors',
  quads: 'quadriceps',
  hamstrings: 'hamstrings',
  calves: 'calves',
  neck: 'neck',
};

/** A taxonomy muscle is "primary" for an exercise from this weight on, "secondary" from SECONDARY_MIN. */
export const PRIMARY_MIN = 0.75;
export const SECONDARY_MIN = 0.3;

/**
 * The library's primary/secondary lists implied by an exercise's weights (a taxonomy muscle
 * takes the largest weight of its regions). With no region at PRIMARY_MIN the strongest one
 * is primary. The bundled lists must equal this (library test), so filters, the calories
 * helper and the muscle map never disagree.
 */
export function taxonomyFromWeights(w: MuscleWeights): { primary: string[]; secondary: string[] } {
  const groups = new Map<string, number>();
  for (const [k, v] of Object.entries(w) as [BodyMuscle, number][]) {
    const g = BODY_TO_TAXONOMY[k];
    groups.set(g, Math.max(groups.get(g) ?? 0, v));
  }
  const sorted = [...groups.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  let primary = sorted.filter(([, v]) => v >= PRIMARY_MIN).map(([g]) => g);
  if (!primary.length && sorted.length) primary = [sorted[0][0]];
  const secondary = sorted.filter(([g, v]) => v >= SECONDARY_MIN && !primary.includes(g)).map(([g]) => g);
  return { primary, secondary };
}
