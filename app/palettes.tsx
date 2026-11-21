import { Stack } from 'expo-router';
import { View } from 'react-native';

import { Icon, Label, PressableScale, Screen, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { darkColors, font, icon, lightColors, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { PALETTES, type Palette } from '@/theme/palettes';

/**
 * TEMPORARY (2026-11-21): try the ten candidate palettes on the phone.
 * Each card is drawn in its own colors; tapping applies it to the whole app.
 * Remove with theme/palettes.ts once one light + one dark are chosen.
 */
export default function PalettesScreen() {
  const current = useSettings((s) => s.paletteId);
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  const pick = (p: Palette) => {
    haptic.select();
    set({ paletteId: p.id });
  };
  const applyDefault = (mode: 'light' | 'dark') => {
    haptic.select();
    set({ paletteId: null, theme: mode });
    toast.info(`Back to the Kubat default (${mode})`);
  };
  const defaults: Palette[] = [
    { id: 'default-light', name: 'Ink & Mint (default)', mode: 'light', idea: 'Kubat light: near-white paper, ink buttons, mint numbers.', colors: lightColors },
    { id: 'default-dark', name: 'Midnight Lime (default)', mode: 'dark', idea: 'Kubat dark: near-black with an electric lime accent.', colors: darkColors },
  ];
  return (
    <>
      <Stack.Screen options={{ title: 'Palettes (preview)' }} />
      <Screen>
        <Text color="textSecondary">
          Tap a palette to apply it to the whole app, then look around Today, Workouts, Diet and Progress. Pick one light and one dark.
          This screen is temporary.
        </Text>
        <Label>Light · 7</Label>
        {PALETTES.filter((p) => p.mode === 'light').map((p, i) => (
          <PaletteCard key={p.id} p={p} n={i + 1} selected={current === p.id} onPress={() => pick(p)} />
        ))}
        <Label>Dark · 3</Label>
        {PALETTES.filter((p) => p.mode === 'dark').map((p, i) => (
          <PaletteCard key={p.id} p={p} n={i + 8} selected={current === p.id} onPress={() => pick(p)} />
        ))}
        <Label>Current default</Label>
        {defaults.map((p) => (
          <PaletteCard key={p.id} p={p} selected={!current && (p.mode === 'dark' ? theme === 'dark' : theme === 'light')} onPress={() => applyDefault(p.mode)} />
        ))}
      </Screen>
    </>
  );
}

/** A palette rendered in its OWN colors: a mini Today card, a button, the category dots. */
function PaletteCard({ p, n, selected, onPress }: { p: Palette; n?: number; selected: boolean; onPress: () => void }) {
  const { c: active } = useTheme();
  const c: ColorTokens = p.colors;
  const cats: [keyof ColorTokens, string][] = [
    ['calories', 'Calories'],
    ['protein', 'Protein'],
    ['carbs', 'Carbs'],
    ['fat', 'Fat'],
    ['water', 'Water'],
    ['workouts', 'Workouts'],
  ];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${p.name}, ${p.mode}`}
      style={{ borderRadius: radius.lg, backgroundColor: c.bg, padding: spacing.md, gap: spacing.md, borderWidth: 2, borderColor: selected ? active.accent : c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Text size="lg" weight="bold" style={{ color: c.text }}>
            {n ? `${n}. ` : ''}
            {p.name}
          </Text>
          <Text size="xs" style={{ color: c.textSecondary }}>
            {p.idea}
          </Text>
        </View>
        {selected ? (
          <View style={{ width: icon.lg + spacing.sm, height: icon.lg + spacing.sm, borderRadius: radius.pill, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={icon.md} color={c.onAccent} strokeWidth={2.5} />
          </View>
        ) : null}
      </View>

      <View style={{ backgroundColor: c.caloriesSoft, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm }}>
        <Text size="xs" weight="medium" style={{ color: c.textSecondary }}>
          Calories left
        </Text>
        <Text size="xl" weight="bold" style={{ color: c.text }}>
          1,101
          <Text size="md" weight="medium" style={{ color: c.textSecondary }}>
            {' kcal'}
          </Text>
        </Text>
        <Bar color={c.calories} track={c.surface} pct={0.55} />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          {(['protein', 'carbs', 'fat'] as const).map((k, i) => (
            <View key={k} style={{ flex: 1, gap: spacing.xs }}>
              <Text size="xs" style={{ color: c.textSecondary }}>
                {k[0].toUpperCase() + k.slice(1)}
              </Text>
              <Bar color={c[k]} track={c.surface} pct={[0.45, 0.63, 0.38][i]} />
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1, minHeight: spacing.xxl + spacing.sm, borderRadius: radius.md, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text weight="semibold" style={{ color: c.onAccent }}>
            Search food
          </Text>
        </View>
        <View style={{ flex: 1, minHeight: spacing.xxl + spacing.sm, borderRadius: radius.md, backgroundColor: c.workoutsSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Text weight="semibold" style={{ color: c.text }}>
            2 of 3 workouts
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {cats.map(([k, label]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <View style={{ width: spacing.md, height: spacing.md, borderRadius: radius.pill, backgroundColor: c[k] }} />
            <Text size="xs" style={{ color: c.textSecondary, fontSize: font.xs }}>
              {label}
            </Text>
          </View>
        ))}
      </View>
    </PressableScale>
  );
}

function Bar({ color, track, pct }: { color: string; track: string; pct: number }) {
  return (
    <View style={{ height: spacing.sm, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} />
    </View>
  );
}
