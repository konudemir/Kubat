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

/* ── Colors: "Ink & Mint" (light) + "Midnight Lime" (dark) ───────────────
 * Chosen by the owner on 2026-11-21 from the palette preview.
 * Light: Swiss-minimal near-white paper, pure ink buttons (the accent is ink),
 * vivid mint for calories. Dark: near-black with an electric lime accent.
 * Category colors are used the same way everywhere (rings, bars, charts,
 * calendar, tags): calories = mint (light) / lime (dark) · protein = raspberry
 * · carbs = honey · fat = violet (light) / teal (dark) · water = blue ·
 * workouts = ember. Each category has a `…Soft` tint for key cards.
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
  bg: '#F1F2EF',
  surface: '#FFFFFF',
  surfaceRaised: '#F2F3F0',
  border: '#E0E1DE',
  control: '#FFFFFF',
  text: '#0D0E11',
  textSecondary: '#4C4F57',
  textMuted: '#6D7079',
  accent: '#121318',
  accentPressed: '#0F1015',
  accentSoft: '#E3E3E3',
  onAccent: '#FFFFFF',
  success: '#14794A',
  successSoft: '#E3EFE9',
  warning: '#9F5500',
  danger: '#C62D35',
  dangerSoft: '#F8E6E7',
  calories: '#0A8C68',
  protein: '#D63A62',
  carbs: '#A26800',
  fat: '#6A4FDB',
  water: '#1E6FD0',
  workouts: '#D9520A',
  caloriesSoft: '#E2F1ED',
  waterSoft: '#E4EEF9',
  workoutsSoft: '#FAEAE2',
  routeLine: '#D9520A',
  tabBar: '#FFFFFF',
  tabActive: '#0D0E11',
  tabInactive: '#6D7079',
  overlay: 'rgba(15, 15, 20, 0.36)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors: ColorTokens = {
  bg: '#0D100E',
  surface: '#161A17',
  surfaceRaised: '#20251F',
  border: '#313630',
  control: '#393E38',
  text: '#F2F5EE',
  textSecondary: '#A9B0A6',
  textMuted: '#7E867C',
  accent: '#C5F23A',
  accentPressed: '#CDF456',
  accentSoft: '#39451E',
  onAccent: '#121806',
  success: '#4CD388',
  successSoft: '#213F2E',
  warning: '#FFB347',
  danger: '#FF6B6B',
  dangerSoft: '#452A28',
  calories: '#C5F23A',
  protein: '#FF6FA3',
  carbs: '#FFC145',
  fat: '#4ECFD6',
  water: '#5EA8FF',
  workouts: '#FF8A4C',
  caloriesSoft: '#39451E',
  waterSoft: '#243645',
  workoutsSoft: '#453022',
  routeLine: '#FF8A4C',
  tabBar: '#212522',
  tabActive: '#F2F5EE',
  tabInactive: '#7E867C',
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
