import { View } from 'react-native';

import { Card, Icon, Text } from '@/components';
import { ALL_START } from '@/features/progress/logic/aggregate';
import { t } from '@/lib/i18n';
import { useSettled } from '@/lib/useSettled';
import { icon, spacing } from '@/theme';
import { importanceOf, muscleGaps } from '../logic/importance';
import { BODY_MUSCLE_NAMES } from '../logic/regions';
import { useMuscleScores } from '../useMuscleScores';
import { Body3D } from './Body3D';
import { LevelLegend } from './MuscleParts';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

const BODY_H = 240;

/** Progress → Strength: front and back of the muscle map for the chosen range; opens the full map. */
export function MuscleMapCard({ start, end }: { start: string; end: string }) {
  const { scores, levels, empty } = useMuscleScores(start, end, { fromFirstSet: start === ALL_START });
  const settled = useSettled();
  if (empty) return null;
  const gaps = muscleGaps(scores).filter((s) => importanceOf(s.muscle) >= 0.6).slice(0, 3);
  const top = [...scores].sort((a, b) => b.perWeek - a.perWeek).filter((s) => s.perWeek > 0).slice(0, 3);
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/muscles')}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text weight="semibold">{t('Muscle map')}</Text>
          <Icon name="chevron-right" size={icon.md} tone="textSecondary" />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', height: BODY_H }}>
          <View style={{ flex: 1 }}>
            {settled ? <Body3D levels={levels} height={BODY_H} angle={0} interactive={false} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            {settled ? <Body3D levels={levels} height={BODY_H} angle={180} interactive={false} /> : null}
          </View>
        </View>
        <LevelLegend />
        {gaps.length ? (
          <Text size="sm" color="textSecondary">
            {t('Missed: {list}', { list: gaps.map((s) => t(BODY_MUSCLE_NAMES[s.muscle])).join(', ') })}
          </Text>
        ) : null}
        {top.length ? (
          <Text size="sm" color="textSecondary">
            {t('Most trained: {list}', { list: top.map((s) => t(BODY_MUSCLE_NAMES[s.muscle])).join(', ') })}
          </Text>
        ) : null}
        <Text size="sm" weight="semibold" color="accent">
          {t('Open the 3D muscle map')}
        </Text>
      </Card>
    </Pressable>
  );
}
