import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/lib/settings';
import { darkColors, lightColors, type ColorTokens } from './colors';

export * from './tokens';
export type { ColorTokens } from './colors';

export type Theme = {
  dark: boolean;
  c: ColorTokens;
};

const ThemeContext = createContext<Theme>({ dark: true, c: darkColors });

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useSettings((s) => s.theme);
  const dark = pref === 'dark' || (pref === 'system' && system !== 'light');
  const value = useMemo<Theme>(() => ({ dark, c: dark ? darkColors : lightColors }), [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Current theme: `const { c } = useTheme(); <View style={{ backgroundColor: c.bg }} />` */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}
