import { View } from 'react-native';

import { Icon, Label, PressableScale, Text, type IconName } from '@/components';
import { haptic } from '@/lib/haptics';
import { t, tk } from '@/lib/i18n';
import { icon, motion, radius, spacing, useTheme, useWide, type ColorTokens } from '@/theme';
import { allParts, ALL_PARTS, NO_PARTS, PARTS, togglePart, type Part, type Parts } from '../logic/range';
import { Pressable } from '@/components/Pressable';

const META: Record<Part, { icon: IconName; label: string; sub: string; tone: keyof ColorTokens }> = {
  gym: { icon: 'dumbbell', label: tk('Gym'), sub: tk('Workouts, sets, PRs'), tone: 'workouts' },
  food: { icon: 'utensils', label: tk('Food'), sub: tk('Calories, macros, meals'), tone: 'calories' },
  water: { icon: 'droplet', label: tk('Water'), sub: tk('Daily water'), tone: 'water' },
  weight: { icon: 'weight', label: tk('Weight'), sub: tk('Weigh-ins'), tone: 'text' },
  body: { icon: 'ruler', label: tk('Measurements'), sub: tk('Waist, arms, body fat…'), tone: 'text' },
  creatine: { icon: 'pill', label: tk('Creatine'), sub: tk('Days taken, dose'), tone: 'text' },
  fasting: { icon: 'hourglass', label: tk('Fasting'), sub: tk('Fasts and their length'), tone: 'text' },
  me: { icon: 'user', label: tk('About me'), sub: tk('Age, height, goal'), tone: 'textSecondary' },
};

/** Switched-off tiles fade back. */
const OFF_OPACITY = 0.55;

/** "What to send": one tile per part, tap to switch it on or off; Select all / Clear. */
export function PartPicker({ value, onChange }: { value: Parts; onChange: (p: Parts) => void }) {
  const { c } = useTheme();
  const cols = useWide() ? 4 : 2;
  const rows: Part[][] = [];
  for (let i = 0; i < PARTS.length; i += cols) rows.push(PARTS.slice(i, i + cols));
  const all = allParts(value);

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Label>{t('What to send')}</Label>
        </View>
        <Pressable
          onPress={() => {
            haptic.select();
            onChange(all ? NO_PARTS : ALL_PARTS);
          }}
          hitSlop={spacing.sm}
          accessibilityRole="button"
          style={({ pressed }) => ({ opacity: pressed ? motion.pressedOpacity : 1 })}>
          <Text size="sm" weight="semibold" color="accent">
            {all ? t('Clear') : t('Select all')}
          </Text>
        </Pressable>
      </View>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap: spacing.sm }}>
          {row.map((k) => {
            const m = META[k];
            const on = value[k];
            return (
              <PressableScale
                key={k}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t(m.label)}
                onPress={() => {
                  haptic.select();
                  onChange(togglePart(value, k));
                }}
                style={{
                  flex: 1,
                  gap: spacing.xs,
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: on ? c.control : c.surfaceRaised,
                  opacity: on ? 1 : OFF_OPACITY,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Icon name={m.icon} size={icon.md} color={on ? c[m.tone] : c.textMuted} />
                  <Icon name={on ? 'check-circle' : 'circle'} size={icon.sm} color={on ? c.text : c.textMuted} />
                </View>
                <Text size="sm" weight="semibold" color={on ? 'text' : 'textSecondary'} numberOfLines={1}>
                  {t(m.label)}
                </Text>
                <Text size="xs" color="textMuted" numberOfLines={2}>
                  {t(m.sub)}
                </Text>
              </PressableScale>
            );
          })}
          {row.length < cols ? <View style={{ flex: cols - row.length }} /> : null}
        </View>
      ))}
    </View>
  );
}
