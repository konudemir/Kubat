/**
 * Kubat design tokens — the ONE place for spacing, type, radii, elevation,
 * motion and colors. Components read colors via `useTheme().c.<token>`;
 * lint forbids raw hex anywhere else.
 *
 * Principles (see CLAUDE.md "Design system"):
 * - One accent (Kubat cyan) for primary actions and key data only.
 * - Areas are separated by surface level + spacing, not borders/shadows.
 * - Semantic colors (success/warning/danger) only where they mean something.
 */

/* ── Spacing: 4 / 8 / 12 / 16 / 24 / 32 ─────────────────────────────────── */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/* ── Type scale: six sizes ─────────────────────────────────────────────── */
export const font = {
  /** Labels, units, captions. */
  xs: 12,
  /** Secondary text, list subtitles. */
  sm: 14,
  /** Body, list titles, inputs. */
  md: 16,
  /** Section titles, card numbers. */
  lg: 20,
  /** Screen titles, hero numbers in cards. */
  xl: 28,
  /** The one big number on a screen (calories, timer). */
  display: 40,
} as const;

export const weight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/** Letter spacing per size (tighter as type grows). */
export const tracking: Record<keyof typeof font, number> = { xs: 0.1, sm: 0, md: 0, lg: -0.3, xl: -0.6, display: -1.2 };

/** Line height per size. */
export const leading: Record<keyof typeof font, number> = { xs: 16, sm: 20, md: 22, lg: 26, xl: 34, display: 46 };

/** Cap for the system font scale so big numbers and tight rows never break. */
export const maxFontScale: Record<keyof typeof font, number> = { xs: 1.6, sm: 1.6, md: 1.5, lg: 1.35, xl: 1.2, display: 1.1 };

/* ── Radii: three (+ full for circles/pills) ───────────────────────────── */
export const radius = {
  /** Inputs, set rows, small controls. */
  sm: 8,
  /** Buttons, chips, tiles. */
  md: 14,
  /** Cards, sheets, the tab bar. */
  lg: 22,
  /** Circles and pills (avatars, badges, segmented thumb). */
  pill: 999,
} as const;

/** The Kubat wordmark (onboarding / sign-in only — a logo, not part of the type scale). */
export const brand = { wordmark: 64, wordmarkDot: 14 } as const;

/* ── Sizes ─────────────────────────────────────────────────────────────── */
/** Minimum touch targets (dp). Mid-workout controls use `large`. */
export const touch = {
  min: 44,
  large: 56,
} as const;

/** Control heights (buttons, chips, segmented, list rows). */
export const control = {
  xs: 32,
  sm: 36,
  md: 48,
  lg: 56,
} as const;

export const icon = {
  sm: 16,
  md: 20,
  lg: 24,
  /** Lucide stroke width — one weight everywhere. */
  stroke: 1.75,
} as const;

/** Floating tab bar geometry (see features/navigation/TabBar.tsx). */
export const tabBar = {
  height: 64,
  /** Gap between the bar and the screen edges / system nav bar. */
  inset: 16,
  plus: 52,
  /** Minimized active-workout bar above the tab bar. */
  workoutBar: 52,
} as const;

/* ── Motion: quick and subtle; only meaningful things animate ──────────── */
export const motion = {
  fast: 150,
  base: 220,
  /** Critically damped (no overshoot): sheets, segmented thumb. */
  spring: { damping: 30, stiffness: 320, mass: 1 },
  /** Controls (buttons, tiles, cards) scale slightly while pressed… */
  pressScale: 0.98,
  /** …list rows dim instead. */
  pressedOpacity: 0.6,
} as const;

/* ── Colors: "Oat & Violet" ───────────────────────────────────────────────
 * Light-first. Warm oat paper, ink text, one confident ultraviolet accent
 * (actions + calories), and a small set of category colors used the same
 * way everywhere (rings, bars, charts, calendar, tags):
 *   calories = violet · protein = raspberry · carbs = honey · fat = teal
 *   water = sky · workouts = ember
 * Each category has a `…Soft` tint for key cards (colored surfaces, not grey boxes).
 */
export type ColorTokens = {
  /** Elevation 0: screen background (warm, never pure white). */
  bg: string;
  /** Elevation 1: cards, lists, tab bar. */
  surface: string;
  /** Elevation 2: inputs, controls and rows on a card, pressed rows. */
  surfaceRaised: string;
  /** Hairline dividers (lists only). */
  border: string;
  /** Selected thumb of segmented controls (sits on surfaceRaised). */
  control: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  /** Tinted surface for the key card on a screen (and the accent's soft fills). */
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  /** Category colors (data: rings, bars, charts, dots, tags) — never for chrome. */
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  water: string;
  workouts: string;
  /** Category tints for key cards. */
  caloriesSoft: string;
  waterSoft: string;
  workoutsSoft: string;
  routeLine: string;
  tabBar: string;
  tabActive: string;
  tabInactive: string;
  /** Scrim behind sheets (elevation 3). */
  overlay: string;
  transparent: string;
  white: string;
  black: string;
};

export const lightColors: ColorTokens = {
  bg: '#F0EADF',
  surface: '#FFFDF9',
  surfaceRaised: '#F2EDE4',
  border: '#E5DED2',
  control: '#FFFFFF',
  text: '#16141F',
  textSecondary: '#5C5766',
  textMuted: '#7A7484',
  accent: '#5B47F0',
  accentPressed: '#4834DA',
  accentSoft: '#ECE9FF',
  onAccent: '#FFFFFF',
  success: '#177F48',
  successSoft: '#E2F4E8',
  warning: '#A8580A',
  danger: '#C8322F',
  dangerSoft: '#FBE7E5',
  calories: '#5B47F0',
  protein: '#D23C74',
  carbs: '#A87100',
  fat: '#0A8D98',
  water: '#2271D6',
  workouts: '#E2531F',
  caloriesSoft: '#ECE9FF',
  waterSoft: '#E4EFFC',
  workoutsSoft: '#FDEBE2',
  routeLine: '#E2531F',
  tabBar: '#FFFDF9',
  tabActive: '#16141F',
  tabInactive: '#7A7484',
  overlay: 'rgba(22, 20, 31, 0.36)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors: ColorTokens = {
  bg: '#121118',
  surface: '#1B1A23',
  surfaceRaised: '#26242F',
  border: '#2F2D39',
  control: '#3A3746',
  text: '#F5F3F8',
  textSecondary: '#ABA6B6',
  textMuted: '#837D8F',
  accent: '#8E80FF',
  accentPressed: '#7A6BF5',
  accentSoft: '#272347',
  onAccent: '#14102E',
  success: '#45C584',
  successSoft: '#18301F',
  warning: '#F2A546',
  danger: '#FF6F6B',
  dangerSoft: '#3A1D1E',
  calories: '#8E80FF',
  protein: '#F26E9E',
  carbs: '#E8B13E',
  fat: '#3CC4CE',
  water: '#5CA6FF',
  workouts: '#FF7C4F',
  caloriesSoft: '#272347',
  waterSoft: '#182A40',
  workoutsSoft: '#3A2219',
  routeLine: '#FF7C4F',
  tabBar: '#22202B',
  tabActive: '#F5F3F8',
  tabInactive: '#837D8F',
  overlay: 'rgba(5, 4, 10, 0.6)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

/** Elevation levels → surface color token (no shadows). Level 3 = sheet over `overlay`. */
export const elevation = {
  0: 'bg',
  1: 'surface',
  2: 'surfaceRaised',
  3: 'surface',
} as const satisfies Record<number, keyof ColorTokens>;
