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

/* ── Colors ────────────────────────────────────────────────────────────── */
export type ColorTokens = {
  /** Elevation 0: screen background. */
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
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  /** Data colors (macro bars, dots) — never for chrome. */
  protein: string;
  carbs: string;
  fat: string;
  calories: string;
  water: string;
  workouts: string;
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

export const darkColors: ColorTokens = {
  bg: '#0B1119',
  surface: '#131B26',
  surfaceRaised: '#1C2633',
  border: '#232E3D',
  control: '#2E3A4B',
  text: '#EEF2F7',
  textSecondary: '#97A3B4',
  textMuted: '#6E7A8C',
  accent: '#45C8E4',
  accentPressed: '#30B2CF',
  accentSoft: 'rgba(69, 200, 228, 0.14)',
  onAccent: '#05202A',
  success: '#4CC38A',
  successSoft: 'rgba(76, 195, 138, 0.16)',
  warning: '#F0A050',
  danger: '#EF6F6C',
  dangerSoft: 'rgba(239, 111, 108, 0.14)',
  protein: '#E3889F',
  carbs: '#D8B46C',
  fat: '#A995EC',
  calories: '#45C8E4',
  water: '#5FA8F2',
  workouts: '#45C8E4',
  routeLine: '#45C8E4',
  tabBar: '#1A2330',
  tabActive: '#EEF2F7',
  tabInactive: '#6E7A8C',
  overlay: 'rgba(3, 6, 10, 0.62)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

export const lightColors: ColorTokens = {
  bg: '#F2F4F7',
  surface: '#FFFFFF',
  surfaceRaised: '#EBEEF2',
  border: '#E0E5EB',
  control: '#FFFFFF',
  text: '#0C1420',
  textSecondary: '#535E70',
  textMuted: '#737D8D',
  accent: '#0A7891',
  accentPressed: '#07647A',
  accentSoft: 'rgba(10, 120, 145, 0.10)',
  onAccent: '#FFFFFF',
  success: '#127A4B',
  successSoft: 'rgba(18, 122, 75, 0.11)',
  warning: '#B05A0C',
  danger: '#C2362E',
  dangerSoft: 'rgba(194, 54, 46, 0.09)',
  protein: '#BF4C72',
  carbs: '#93701F',
  fat: '#6E52C4',
  calories: '#0A7891',
  water: '#2A73BD',
  workouts: '#0A7891',
  routeLine: '#0A7891',
  tabBar: '#FFFFFF',
  tabActive: '#0C1420',
  tabInactive: '#737D8D',
  overlay: 'rgba(12, 20, 32, 0.38)',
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
