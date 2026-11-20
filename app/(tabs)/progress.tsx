import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Enter, Segmented, TabScreen } from '@/components';
import { BodySection } from '@/features/progress/components/BodySection';
import { NutritionSection } from '@/features/progress/components/NutritionSection';
import { StrengthSection } from '@/features/progress/components/StrengthSection';
import { RANGES, rangeStart, type RangeKey } from '@/features/progress/logic/aggregate';
import { today } from '@/lib/dates';
import { spacing } from '@/theme';

type Segment = 'body' | 'strength' | 'nutrition';

export default function Progress() {
  const [seg, setSeg] = useState<Segment>('body');
  const [range, setRange] = useState<RangeKey>('1M');
  const end = today();
  const start = rangeStart(range, end);
  return (
    <TabScreen title="Progress">
      <Segmented<Segment>
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'body', label: 'Body' },
          { value: 'strength', label: 'Strength' },
          { value: 'nutrition', label: 'Nutrition' },
        ]}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {RANGES.map((r) => (
          <Chip key={r.value} small label={r.label} selected={r.value === range} onPress={() => setRange(r.value)} />
        ))}
      </View>
      <Enter key={seg}>
        {seg === 'body' ? <BodySection start={start} end={end} /> : seg === 'strength' ? <StrengthSection start={start} end={end} /> : <NutritionSection start={start} end={end} />}
      </Enter>
    </TabScreen>
  );
}
