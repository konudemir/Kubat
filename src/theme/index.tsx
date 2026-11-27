import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useSettings } from '@/lib/settings';
import { darkColors, lightColors, type ColorTokens } from './tokens';

export * from './tokens';

export type Theme = {
  dark: boolean;
  c: ColorTokens;
};

const ThemeContext = createContext<Theme>({ dark: false, c: lightColors });

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const dark = useSettings((s) => s.theme) === 'dark';
  const value = useMemo<Theme>(() => ({ dark, c: dark ? darkColors : lightColors }), [dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Current theme: `const { c } = useTheme(); <View style={{ backgroundColor: c.bg }} />` */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export { centeredColumn, isWideWidth, useWide } from './layout';
