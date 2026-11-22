import { View } from 'react-native';

import { Card, Icon, Label, Row, Text } from '@/components';
import { icon, spacing } from '@/theme';
import { titleCase } from '../exercises';
import { TRACKINGS } from '../logic/tracking';
import type { Exercise } from '../types';

const LEVEL: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Advanced' };

/** Exercise page → About: muscles, equipment, level, how it's logged, steps, cues and common mistakes. */
export function ExerciseAbout({ ex }: { ex: Exercise }) {
  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <Row style={{ flexWrap: 'wrap' }}>
          <Label>Primary</Label>
          <Text>{titleCase(ex.primaryMuscles.join(', ') || '—')}</Text>
        </Row>
        {ex.secondaryMuscles.length ? (
          <Row style={{ flexWrap: 'wrap' }}>
            <Label>Secondary</Label>
            <Text color="textSecondary">{titleCase(ex.secondaryMuscles.join(', '))}</Text>
          </Row>
        ) : null}
        <Row>
          <Label>Equipment</Label>
          <Text>{titleCase(ex.equipment)}</Text>
        </Row>
        {ex.level ? (
          <Row>
            <Label>Level</Label>
            <Text>{LEVEL[ex.level] ?? titleCase(ex.level)}</Text>
          </Row>
        ) : null}
        <Row>
          <Label>Logged as</Label>
          <Text>{TRACKINGS.find((t) => t.value === ex.tracking)?.label}</Text>
        </Row>
      </Card>
      {ex.instructions.length ? (
        <Card style={{ gap: spacing.sm }}>
          <Label>How to</Label>
          {ex.instructions.map((s, i) => (
            <Text key={i} color="textSecondary">
              {i + 1}. {s}
            </Text>
          ))}
        </Card>
      ) : null}
      {ex.tips.length ? (
        <Card style={{ gap: spacing.sm }}>
          <Label>Form cues</Label>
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
          <Label>Common mistakes</Label>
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
