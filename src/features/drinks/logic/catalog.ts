/**
 * Drink presets (caffeine from EFSA/USDA typical values, alcohol by ABV;
 * kcal = typical per serving). `label` is marked with tk() — call t() where shown.
 */
import { tk } from '@/lib/i18n';

export type DrinkKind = 'caffeine' | 'alcohol';

export type DrinkPreset = {
  key: string;
  kind: DrinkKind;
  label: string;
  volumeMl: number;
  /** Alcohol drinks: % ABV. */
  abv?: number;
  /** Caffeine drinks: mg per serving. */
  caffeineMg?: number;
  kcal: number;
  /** Milk drinks: macros for the food log (else carbs = calories not from alcohol). */
  macros?: { protein_g: number; carbs_g: number; fat_g: number };
};

export const DRINK_PRESETS: readonly DrinkPreset[] = [
  { key: 'espresso', kind: 'caffeine', label: tk('Espresso'), volumeMl: 30, caffeineMg: 63, kcal: 2 },
  { key: 'double-espresso', kind: 'caffeine', label: tk('Double espresso'), volumeMl: 60, caffeineMg: 126, kcal: 4 },
  { key: 'filter-coffee', kind: 'caffeine', label: tk('Filter coffee'), volumeMl: 240, caffeineMg: 95, kcal: 2 },
  { key: 'americano', kind: 'caffeine', label: tk('Americano'), volumeMl: 350, caffeineMg: 126, kcal: 5 },
  { key: 'latte', kind: 'caffeine', label: tk('Latte'), volumeMl: 350, caffeineMg: 126, kcal: 190, macros: { protein_g: 12, carbs_g: 18, fat_g: 7 } },
  { key: 'cappuccino', kind: 'caffeine', label: tk('Cappuccino'), volumeMl: 240, caffeineMg: 75, kcal: 120, macros: { protein_g: 8, carbs_g: 11, fat_g: 5 } },
  { key: 'turkish-coffee', kind: 'caffeine', label: tk('Turkish coffee'), volumeMl: 65, caffeineMg: 60, kcal: 10 },
  { key: 'instant-coffee', kind: 'caffeine', label: tk('Instant coffee'), volumeMl: 240, caffeineMg: 60, kcal: 4 },
  { key: 'black-tea', kind: 'caffeine', label: tk('Tea (glass)'), volumeMl: 100, caffeineMg: 25, kcal: 1 },
  { key: 'tea-cup', kind: 'caffeine', label: tk('Tea (mug)'), volumeMl: 240, caffeineMg: 47, kcal: 2 },
  { key: 'green-tea', kind: 'caffeine', label: tk('Green tea'), volumeMl: 240, caffeineMg: 28, kcal: 2 },
  { key: 'cola', kind: 'caffeine', label: tk('Cola (can)'), volumeMl: 330, caffeineMg: 32, kcal: 139 },
  { key: 'cola-zero', kind: 'caffeine', label: tk('Cola zero (can)'), volumeMl: 330, caffeineMg: 32, kcal: 1 },
  { key: 'energy', kind: 'caffeine', label: tk('Energy drink (250 ml)'), volumeMl: 250, caffeineMg: 80, kcal: 112 },
  { key: 'energy-large', kind: 'caffeine', label: tk('Energy drink (500 ml)'), volumeMl: 500, caffeineMg: 160, kcal: 225 },
  { key: 'pre-workout', kind: 'caffeine', label: tk('Pre-workout'), volumeMl: 300, caffeineMg: 200, kcal: 10 },
  { key: 'caffeine-pill', kind: 'caffeine', label: tk('Caffeine tablet'), volumeMl: 0, caffeineMg: 200, kcal: 0 },

  { key: 'beer-small', kind: 'alcohol', label: tk('Beer (33 cl)'), volumeMl: 330, abv: 5, kcal: 140 },
  { key: 'beer', kind: 'alcohol', label: tk('Beer (50 cl)'), volumeMl: 500, abv: 5, kcal: 215 },
  { key: 'strong-beer', kind: 'alcohol', label: tk('Strong beer (50 cl)'), volumeMl: 500, abv: 8, kcal: 320 },
  { key: 'wine', kind: 'alcohol', label: tk('Wine (glass)'), volumeMl: 150, abv: 12.5, kcal: 125 },
  { key: 'wine-large', kind: 'alcohol', label: tk('Wine (large glass)'), volumeMl: 250, abv: 12.5, kcal: 210 },
  { key: 'raki', kind: 'alcohol', label: tk('Raki (single)'), volumeMl: 50, abv: 45, kcal: 125 },
  { key: 'raki-double', kind: 'alcohol', label: tk('Raki (double)'), volumeMl: 100, abv: 45, kcal: 250 },
  { key: 'shot', kind: 'alcohol', label: tk('Shot (vodka, gin, tequila)'), volumeMl: 40, abv: 40, kcal: 90 },
  { key: 'whisky', kind: 'alcohol', label: tk('Whisky'), volumeMl: 50, abv: 40, kcal: 110 },
  { key: 'cocktail', kind: 'alcohol', label: tk('Cocktail'), volumeMl: 200, abv: 12, kcal: 220 },
  { key: 'cider', kind: 'alcohol', label: tk('Cider (50 cl)'), volumeMl: 500, abv: 4.5, kcal: 210 },
  { key: 'champagne', kind: 'alcohol', label: tk('Sparkling wine'), volumeMl: 125, abv: 12, kcal: 95 },
];

export const presetsOf = (kind: DrinkKind) => DRINK_PRESETS.filter((p) => p.kind === kind);
export const presetByKey = (key: string) => DRINK_PRESETS.find((p) => p.key === key);
