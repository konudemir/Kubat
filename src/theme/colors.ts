/**
 * "Ocean" color scheme (navy + cyan). The ONLY place raw colors live.
 * Components must use these tokens via useTheme() — lint forbids raw hex
 * elsewhere. To retheme the app, edit this file only.
 */
export type ColorTokens = {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  successSoft: string;
  protein: string;
  carbs: string;
  fat: string;
  calories: string;
  water: string;
  routeLine: string;
  tabBar: string;
  tabActive: string;
  tabInactive: string;
  overlay: string;
  transparent: string;
  white: string;
  black: string;
};

export const darkColors: ColorTokens = {
  bg: '#0B1220',
  surface: '#121B2D',
  surfaceRaised: '#1C2638',
  border: '#26324A',
  text: '#E8EEF7',
  textSecondary: '#7D8BA3',
  textMuted: '#55627A',
  accent: '#22D3EE',
  accentPressed: '#06B6D4',
  accentSoft: 'rgba(34, 211, 238, 0.15)',
  onAccent: '#0B1220',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.15)',
  successSoft: 'rgba(52, 211, 153, 0.15)',
  protein: '#F472B6',
  carbs: '#FBBF24',
  fat: '#A78BFA',
  calories: '#22D3EE',
  water: '#38BDF8',
  routeLine: '#22D3EE',
  tabBar: '#121B2D',
  tabActive: '#22D3EE',
  tabInactive: '#55627A',
  overlay: 'rgba(5, 9, 18, 0.7)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};

export const lightColors: ColorTokens = {
  bg: '#F5F8FC',
  surface: '#FFFFFF',
  surfaceRaised: '#EEF3F9',
  border: '#D9E1EC',
  text: '#0B1220',
  textSecondary: '#5B6880',
  textMuted: '#8A96AB',
  accent: '#0891B2',
  accentPressed: '#0E7490',
  accentSoft: 'rgba(8, 145, 178, 0.12)',
  onAccent: '#FFFFFF',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.1)',
  successSoft: 'rgba(5, 150, 105, 0.12)',
  protein: '#DB2777',
  carbs: '#D97706',
  fat: '#7C3AED',
  calories: '#0891B2',
  water: '#0284C7',
  routeLine: '#0891B2',
  tabBar: '#FFFFFF',
  tabActive: '#0891B2',
  tabInactive: '#8A96AB',
  overlay: 'rgba(11, 18, 32, 0.45)',
  transparent: 'transparent',
  white: '#FFFFFF',
  black: '#000000',
};
