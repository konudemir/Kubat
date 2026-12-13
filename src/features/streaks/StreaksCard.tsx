import { View } from 'react-native';

import { Card, Icon, Text, type IconName } from '@/components';
import { t, tk, tp } from '@/lib/i18n';
import { icon, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import type { Streak, StreakKey } from './logic';
import { useStreaks } from './useStreaks';

export const STREAK_INFO: Record<StreakKey, { icon: IconName; label: string; tone: keyof ColorTokens }> = {
  food: { icon: 'utensils', label: tk('Food logged'), tone: 'calories' },
  protein: { icon: 'target', label: tk('Protein goal'), tone: 'protein' },
  water: { icon: 'droplet', label: tk('Water goal'), tone: 'water' },
  workouts: { icon: 'dumbbell', label: tk('Workout goal'), tone: 'workouts' },
  creatine: { icon: 'pill', label: tk('Creatine'), tone: 'text' },
  alcoholFree: { icon: 'wine-off', label: tk('Alcohol-free'), tone: 'text' },
};

export function streakValue(s: Streak): string {
  return s.unit === 'weeks' ? tp(s.current, '{n} week', '{n} weeks', { n: s.current }) : tp(s.current, '{n} day', '{n} days', { n: s.current });
}

/** Today: every habit streak in a 2-column grid (current + best). */
export function StreaksCard() {
  const { c } = useTheme();
  const list = useStreaks();
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="flame" size={icon.sm} tone="warning" />
        <Text weight="semibold" style={{ flex: 1 }}>
          {t('Streaks')}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {list.map((s) => {
          const info = STREAK_INFO[s.key];
          return (
            <View
              key={s.key}
              accessibilityLabel={`${t(info.label)}: ${streakValue(s)}`}
              style={{ flexBasis: '47%', flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: c.surfaceRaised, gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <Icon name={info.icon} size={icon.sm} tone={s.current > 0 ? info.tone : 'textMuted'} />
                <Text size="xs" color="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
                  {t(info.label)}
                </Text>
                {s.doneToday ? <Icon name="check" size={icon.sm} tone="success" /> : null}
              </View>
              <Text size="lg" weight="bold" color={s.current > 0 ? 'text' : 'textMuted'}>
                {streakValue(s)}
              </Text>
              <Text size="xs" color="textMuted">
                {t('Best {n}', { n: s.best })}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
