/** Spacing, radii and typography scale. Use these instead of magic numbers. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  /** Cards / sheets. */
  card: 20,
  xxl: 28,
  pill: 999,
} as const;

export const font = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 40,
  hero: 52,
} as const;

export const weight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
} as const;

/** Minimum touch target (dp). Mid-workout / mid-run buttons should be >= this. */
export const touch = {
  min: 44,
  large: 56,
} as const;

/** Floating tab bar geometry (see src/components/TabBar.tsx). */
export const tabBar = {
  height: 64,
  /** Gap between the bar and the screen edges / system nav bar. */
  inset: 16,
  plus: 58,
} as const;

/** Standard motion values. */
export const motion = {
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
  springSoft: { damping: 22, stiffness: 140, mass: 1 },
  pressScale: 0.97,
  stagger: 60,
} as const;
