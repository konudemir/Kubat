import { View } from 'react-native';

import { Card, Label, Text } from '@/components';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';

/** "How it's measured": the method and the studies behind it, in plain words. */
export function MuscleScience() {
  const lines = [
    t('Every finished working set counts for each muscle by how much that exercise uses it: 1 for the muscle it targets, about ½ for big helpers, less for small ones. These shares come from muscle-activity and muscle-growth studies for each exercise.'),
    t('Warm-ups don’t count, a drop set counts ½, a hold counts fully from 30 seconds, and 30 minutes of cardio counts about one set.'),
    t('The total is turned into sets per week. Studies find about 10–20 hard sets per muscle per week grows muscle best, around 4 keeps it, and past 20 each extra set adds little.'),
    t('Growth stimulus follows that curve of diminishing returns: 10 sets ≈ 75 %, 20 sets ≈ 94 %.'),
  ];
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{t('How it’s measured')}</Label>
      {lines.map((l, i) => (
        <Text key={i} size="sm" color="textSecondary">
          {l}
        </Text>
      ))}
      <View style={{ gap: spacing.xs }}>
        <Text size="xs" color="textMuted">
          {t('Sources: Schoenfeld et al. 2017 and 2016; Pelland et al. 2025; Baz-Valle et al. 2022; Kubo et al. 2019; Maeo et al. 2023.')}
        </Text>
        <Text size="xs" color="textMuted">
          {t('An estimate to guide your training, not a measurement of your muscles.')}
        </Text>
      </View>
    </Card>
  );
}
