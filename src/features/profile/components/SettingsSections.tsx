import { View } from 'react-native';

import { Button, Card, Label, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

export { TargetsSection } from '@/features/goals/components/TargetsSection';

const RESTS = [60, 90, 120, 150, 180, 240];

export function WorkoutSection({ bare }: { bare?: boolean } = {}) {
  const rest = useSettings((s) => s.defaultRestSeconds);
  const set = useSettings((s) => s.set);
  const Wrap = bare ? View : Card;
  return (
    <Wrap style={{ gap: spacing.md }}>
      {bare ? null : <Label>{t('Default rest timer')}</Label>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {RESTS.map((s) => (
          <Button key={s} title={formatDuration(s)} small variant={s === rest ? 'primary' : 'secondary'} onPress={() => set({ defaultRestSeconds: s })} />
        ))}
      </View>
      <Text size="xs" color="textMuted">
        {t('Change the rest for one exercise from its timer button during a workout.')}
      </Text>
    </Wrap>
  );
}
