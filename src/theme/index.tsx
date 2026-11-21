import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/lib/settings';
import { paletteById } from './palettes';
import { darkColors, lightColors, type ColorTokens } from './tokens';

export * from './tokens';

export type Theme = {
  dark: boolean;
  c: ColorTokens;
};

const ThemeContext = createContext<Theme>({ dark: false, c: lightColors });

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useSettings((s) => s.theme);
  const paletteId = useSettings((s) => s.paletteId);
  const dark = pref === 'dark' || (pref === 'system' && system !== 'light');
  const value = useMemo<Theme>(() => {
    // TEMPORARY: a preview palette overrides the theme (and decides light/dark).
    const p = paletteById(paletteId);
    if (p) return { dark: p.mode === 'dark', c: p.colors };
    return { dark, c: dark ? darkColors : lightColors };
  }, [dark, paletteId]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Current theme: `const { c } = useTheme(); <View style={{ backgroundColor: c.bg }} />` */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}
