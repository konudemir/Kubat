import { router } from 'expo-router';
import { useState } from 'react';

import { Card, Divider, Enter, ListItem, Segmented, TabScreen } from '@/components';
import { BodySection } from '@/features/progress/components/BodySection';
import { NutritionSection } from '@/features/progress/components/NutritionSection';
import { StrengthSection } from '@/features/progress/components/StrengthSection';
import { RANGES, rangeStart, type RangeKey } from '@/features/progress/logic/aggregate';
import { today } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';

type Segment = 'body' | 'strength' | 'nutrition';

export default function Progress() {
  const [seg, setSeg] = useState<Segment>('body');
  const [range, setRange] = useState<RangeKey>('1M');
  const end = today();
  const start = rangeStart(range, end);
  return (
    <TabScreen title={t('Progress')}>
      <Segmented<Segment>
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'body', label: t('Body') },
          { value: 'strength', label: t('Strength') },
          { value: 'nutrition', label: t('Nutrition') },
        ]}
      />
      <Segmented<RangeKey> small value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} />
      <Enter key={seg}>
        {seg === 'body' ? <BodySection start={start} end={end} /> : seg === 'strength' ? <StrengthSection start={start} end={end} /> : <NutritionSection start={start} end={end} />}
      </Enter>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        <ListItem icon="calendar-range" title={t('Month & year recap')} subtitle={t('Your training, eating and weight, month by month')} onPress={() => router.push('/recap')} />
        <Divider inset />
        <ListItem icon="share-2" title={t('Share progress')} subtitle={t('Make an image of your week, month or year')} onPress={() => router.push('/share')} />
      </Card>
    </TabScreen>
  );
}
