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

/**
 * "Kubat the Bull" logo colors — the same in both themes (it is the app icon).
 * Must match COLORS in scripts/brand-svg.mjs (a test checks); geometry lives in assets/brand/bull.json.
 */
export const brandColors = { from: '#C9522A', to: '#8E3418', cream: '#FFF4E6', muzzle: '#F2B48A', ink: '#22160E' } as const;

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

/**
 * Wide windows (the web app on a laptop/desktop, ≥ `wideMinWidth`): a sidebar replaces the
 * floating tab bar and screen content is centered at `contentMaxWidth` (src/theme/layout.ts).
 */
export const layout = {
  wideMinWidth: 900,
  sidebarWidth: 240,
  contentMaxWidth: 760,
  sheetMaxWidth: 560,
  /** Sign-in / sign-up / onboarding: one narrow column. */
  formMaxWidth: 480,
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

/* ── Colors: "Desert Clay" (light) + "Ember Night" (dark) ───────────────
 * Chosen by the owner on 2026-11-22. Light is the default.
 * Light: sun-baked clay paper, terracotta accent and calories.
 * Dark: warm charcoal with glowing amber accent and calories.
 * Category colors are used the same way everywhere (rings, bars, charts,
 * calendar, tags): calories = terracotta (light) / amber (dark) · protein =
 * raspberry · carbs = honey · fat = teal · water = blue · workouts = indigo
 * (light) / violet (dark). Each category has a `…Soft` tint for key cards.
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
  /** 1 px outline of the calories card (a slightly darker shade of caloriesSoft) so it stands off the background. */
  caloriesEdge: string;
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
  bg: '#F1E6DA',
  surface: '#FFFAF4',
  surfaceRaised: '#F2E7DB',
  border: '#E1D6CB',
  control: '#FFFFFF',
  text: '#22160E',
  textSecondary: '#5C4A3D',
  textMuted: '#836F62',
  accent: '#B0431F',
  accentPressed: '#973A1B',
  accentSoft: '#F6E4DA',
  onAccent: '#FFFFFF',
  success: '#2B7136',
  successSoft: '#E6EADD',
  warning: '#965000',
  danger: '#BD2B28',
  dangerSoft: '#F7E1DC',
  calories: '#B0431F',
  protein: '#A4305F',
  carbs: '#8C6700',
  fat: '#22777A',
  water: '#2C63AC',
  workouts: '#5148C4',
  caloriesSoft: '#F6E4DA',
  waterSoft: '#E6E8EB',
  workoutsSoft: '#EAE5EE',
  caloriesEdge: '#E4C8B7',
  routeLine: '#5148C4',
  tabBar: '#FFFAF4',
  tabActive: '#22160E',
  tabInactive: '#836F62',
  overlay: 'rgba(15, 15, 20, 0.36)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors: ColorTokens = {
  bg: '#15110E',
  surface: '#1F1915',
  surfaceRaised: '#2A221D',
  border: '#3A332D',
  control: '#433B36',
  text: '#F7F1EB',
  textSecondary: '#B5A89D',
  textMuted: '#8A7D73',
  accent: '#FF9F43',
  accentPressed: '#FFAC5D',
  accentSoft: '#4C341E',
  onAccent: '#271503',
  success: '#5CCB86',
  successSoft: '#2B3D2C',
  warning: '#F2C14B',
  danger: '#FF6D63',
  dangerSoft: '#4C2A25',
  calories: '#FF9F43',
  protein: '#FF6F91',
  carbs: '#E9CB52',
  fat: '#4CC9C0',
  water: '#6AAEFF',
  workouts: '#B58CFF',
  caloriesSoft: '#4C341E',
  waterSoft: '#2E3744',
  workoutsSoft: '#3D3044',
  caloriesEdge: '#664831',
  routeLine: '#B58CFF',
  tabBar: '#2A2420',
  tabActive: '#F7F1EB',
  tabInactive: '#8A7D73',
  overlay: 'rgba(0, 0, 0, 0.62)',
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
