import { View } from 'react-native';

import { Segmented, Text } from '@/components';
import { t } from '@/lib/i18n';
import type { WeightUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { useRestPrefs } from '../state/restPrefs';
import { useExerciseUnit } from '../useExerciseUnit';

/** "Weight unit  [kg | lb]" for one exercise. Only changes how weights are typed and shown. */
export function WeightUnitRow({ exerciseId }: { exerciseId: string }) {
  const unit = useExerciseUnit(exerciseId);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <Text size="sm" color="textSecondary" style={{ flex: 1 }}>
        {t('Weight unit')}
      </Text>
      <View style={{ width: spacing.xxl * 4 }}>
        <Segmented<WeightUnit> small value={unit} onChange={(u) => useRestPrefs.getState().setUnit(exerciseId, u)} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} />
      </View>
    </View>
  );
}
