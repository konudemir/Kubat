import { View } from 'react-native';

import { DayRing, Text, type RingSpec } from '@/components';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';

const MINI = 22;
const EMPTY: RingSpec = { top: null, core: null, left: null, right: null };
const ON = { color: 'workouts', hit: true, opacity: 1 } as const;

function Item({ spec, label }: { spec: RingSpec; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <DayRing spec={spec} size={MINI} stroke={4} />
      <Text size="xs" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}

/** Explains the calendar day ring: which arc is which, and solid (hit) vs faded (close). */
export function RingLegend() {
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md }}>
        <Item spec={{ ...EMPTY, top: ON }} label={t('Workout')} />
        <Item spec={{ ...EMPTY, core: ON }} label={t('Core workout')} />
        <Item spec={{ ...EMPTY, left: { color: 'calories', hit: true, opacity: 1 } }} label={t('Calories under goal')} />
        <Item spec={{ ...EMPTY, right: { color: 'protein', hit: true, opacity: 1 } }} label={t('Protein 80 %+')} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md }}>
        <Item spec={{ top: ON, core: ON, left: { color: 'calories', hit: true, opacity: 1 }, right: { color: 'protein', hit: true, opacity: 1 } }} label={t('Solid = goal hit')} />
        <Item spec={{ ...EMPTY, left: { color: 'calories', hit: false, opacity: 0.4 }, right: { color: 'protein', hit: false, opacity: 0.4 } }} label={t('Faded = close')} />
      </View>
    </View>
  );
}
