import { View } from 'react-native';

import { Card, ProgressBar, Text } from '@/components';
import { t, tk } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { motion, spacing, useTheme } from '@/theme';
import { coverage, importanceOf, MUSCLE_IMPORTANCE, muscleGaps, type Importance } from '../logic/importance';
import { BODY_MUSCLE_NAMES } from '../logic/regions';
import type { MuscleScore } from '../logic/stimulus';
import { LevelSwatch } from './MuscleParts';
import { Pressable } from '@/components/Pressable';

const IMPORTANCE_NAMES: Record<Importance, string> = {
  key: tk('Key muscle'),
  support: tk('Support muscle'),
  minor: tk('Minor muscle'),
  optional: tk('Optional'),
};
export const importanceName = (i: Importance) => t(IMPORTANCE_NAMES[i]);

/** Balance score + the muscles this period missed or barely trained, most important first. */
export function MuscleGaps({ scores, onPick }: { scores: MuscleScore[]; onPick: (s: MuscleScore) => void }) {
  const { c } = useTheme();
  const gaps = muscleGaps(scores);
  const score = Math.round(coverage(scores) * 100);
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          <Text weight="semibold">{t('Balance')}</Text>
          <Text weight="semibold">{t('{n} %', { n: score })}</Text>
        </View>
        <ProgressBar value={score} max={100} color="workouts" />
        <Text size="xs" color="textSecondary">
          {t('Share of your muscles getting at least 4 sets a week, with key muscles counting most.')}
        </Text>
      </View>
      {gaps.length ? (
        <View style={{ gap: spacing.sm }}>
          <Text weight="semibold">{t('Missed muscles')}</Text>
          {gaps.map((g) => (
            <Pressable
              key={g.muscle}
              accessibilityRole="button"
              onPress={() => onPick(g)}
              style={({ pressed }) => ({
                opacity: pressed ? motion.pressedOpacity : 1,
              })}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                <LevelSwatch level={g.level} importance={importanceOf(g.muscle)} />
                <View style={{ flex: 1 }}>
                  <Text size="sm">{t(BODY_MUSCLE_NAMES[g.muscle])}</Text>
                  <Text size="xs" color="textSecondary">
                    {importanceName(MUSCLE_IMPORTANCE[g.muscle])}
                  </Text>
                </View>
                <Text size="sm" style={{ color: g.level === 0 ? c.danger : c.textSecondary }}>
                  {g.level === 0 ? t('No sets') : t('{n} sets/wk', { n: trimNumber(g.perWeek, 1) })}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text size="sm" color="textSecondary">
          {t('Every muscle got at least 4 sets a week. Nicely balanced.')}
        </Text>
      )}
    </Card>
  );
}
