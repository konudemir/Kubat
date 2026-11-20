/**
 * Inter (via @expo-google-fonts/inter — JS + .ttf assets, loaded at runtime
 * with expo-font, so it ships OTA; NOT registered in the expo-font config
 * plugin, which would change the native fingerprint).
 *
 * On Android a custom font ignores `fontWeight`, so each weight is its own
 * family. <Text> picks the family from its `weight` prop once fonts are ready
 * (falls back to the system font until then / if loading fails).
 */
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { create } from 'zustand';

import type { weight } from './tokens';

export const INTER_FONTS = { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold };

export const FONT_FAMILY: Record<keyof typeof weight, keyof typeof INTER_FONTS> = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
};

/** true once Inter finished loading. */
export const useFontsReady = create<{ ready: boolean }>()(() => ({ ready: false }));
