import { View } from 'react-native';

import { Label, NumberCell, Segmented, Text } from '@/components';
import { t } from '@/lib/i18n';
import { groupNumber, parseDecimal } from '@/lib/units';
import { spacing } from '@/theme';
import { usableDeviceKcal, type Entry, type EntryBurn } from '../logic/calc';

/** Calories a watch or cardio machine showed: used as is (active or total), with Kubat's own guess beside it. */
export function DeviceKcalField({ entry, burn, onChange }: { entry: Entry; burn: EntryBurn; onChange: (patch: Partial<Entry>) => void }) {
  const has = !!entry.deviceKcal;
  const bad = has && !usableDeviceKcal(entry.deviceKcal, entry.minutes);
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Label style={{ flex: 1 }}>{t('Calories from your watch (optional)')}</Label>
        <NumberCell
          width={88}
          decimal={false}
          value={entry.deviceKcal ? String(entry.deviceKcal) : ''}
          placeholder="—"
          accessibilityLabel={t('Calories from your watch (optional)')}
          onChangeText={(v) => onChange({ deviceKcal: Math.round(parseDecimal(v) ?? 0) || null })}
        />
        <Text size="sm" color="textSecondary">
          kcal
        </Text>
      </View>
      {has ? (
        <Segmented
          small
          options={[
            { value: 'active', label: t('Active calories') },
            { value: 'total', label: t('Total calories') },
          ]}
          value={entry.deviceKcalKind ?? 'active'}
          onChange={(v) => onChange({ deviceKcalKind: v })}
        />
      ) : null}
      <Text size="xs" color={bad ? 'warning' : 'textSecondary'}>
        {bad
          ? t('That is more than seems possible for {min} min, so it is not used.', { min: entry.minutes })
          : burn.method === 'device'
            ? t('Your number is used. Kubat would have guessed {kcal} kcal.', { kcal: groupNumber(burn.formulaNet) })
            : t('From a watch or the cardio machine. Active = only the exercise part; Total = including what you burn at rest.')}
      </Text>
    </View>
  );
}
