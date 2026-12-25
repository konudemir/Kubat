import { View } from 'react-native';

import { Card, Icon, Label, Row, Text } from '@/components';
import { icon, spacing } from '@/theme';
import { equipmentLabel, musclesLabel, titleCase } from '../exercises';
import { TRACKINGS } from '../logic/tracking';
import { WeightUnitRow } from './WeightUnitRow';
import type { Exercise } from '../types';
import { t } from '@/lib/i18n';
import { MuscleWeightsCard } from '@/features/muscles/components/MuscleWeightsCard';

const LEVEL: Record<string, string> = { get beginner() { return t('Beginner'); }, get intermediate() { return t('Intermediate'); }, get expert() { return t('Advanced'); } };

/** Exercise page → About: muscles, equipment, level, how it's logged, steps, cues and common mistakes. */
export function ExerciseAbout({ ex, full = true }: { ex: Exercise; /** false = only what fills the first screen (while it slides in). */ full?: boolean }) {
  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <Row style={{ flexWrap: 'wrap' }}>
          <Label>{t('Primary')}</Label>
          <Text>{musclesLabel(ex.primaryMuscles) || '—'}</Text>
        </Row>
        {ex.secondaryMuscles.length ? (
          <Row style={{ flexWrap: 'wrap' }}>
            <Label>{t('Secondary')}</Label>
            <Text color="textSecondary">{musclesLabel(ex.secondaryMuscles)}</Text>
          </Row>
        ) : null}
        <Row>
          <Label>{t('Equipment')}</Label>
          <Text>{equipmentLabel(ex.equipment)}</Text>
        </Row>
        {ex.level ? (
          <Row>
            <Label>{t('Level')}</Label>
            <Text>{LEVEL[ex.level] ?? titleCase(ex.level)}</Text>
          </Row>
        ) : null}
        <Row>
          <Label>{t('Logged as')}</Label>
          <Text>{TRACKINGS.find((tv) => tv.value === ex.tracking)?.label}</Text>
        </Row>
        {ex.tracking === 'weight_reps' || ex.tracking === 'bodyweight' ? <WeightUnitRow exerciseId={ex.id} /> : null}
      </Card>
      <MuscleWeightsCard ex={ex} />
      {full ? <AboutDetails ex={ex} /> : null}
    </>
  );
}

function AboutDetails({ ex }: { ex: Exercise }) {
  return (
    <>
      {ex.instructions.length ? (
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('How to')}</Label>
          {ex.instructions.map((s, i) => (
            <Text key={i} color="textSecondary">
              {i + 1}. {s}
            </Text>
          ))}
        </Card>
      ) : null}
      {ex.tips.length ? (
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('Form cues')}</Label>
          {ex.tips.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Icon name="check" size={icon.sm} tone="success" />
              <Text color="textSecondary" style={{ flex: 1 }}>
                {s}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
      {ex.mistakes.length ? (
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('Common mistakes')}</Label>
          {ex.mistakes.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Icon name="x" size={icon.sm} tone="danger" />
              <Text color="textSecondary" style={{ flex: 1 }}>
                {s}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}
