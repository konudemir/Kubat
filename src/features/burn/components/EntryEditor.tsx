import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, ChipRow, Input, Label, Num, NumberCell, PressableScale, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { distanceFromDisplay, distanceToDisplay, groupNumber, metersPerUnit, parseDecimal, trimNumber, type DistanceUnit } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { entryBurn, HR_MAX, HR_MIN, paceSecondsPer, usableHeartRate, type BurnProfile, type Entry } from '../logic/calc';
import { CUSTOM_ACTIVITY, findActivity, INTENSITIES } from '../logic/catalog';
import { entryName, intensityHint, intensityLabel } from '../labels';

const MINUTES = [10, 15, 20, 30, 45, 60, 90, 120];

type Props = {
  profile: BurnProfile;
  initial: Entry;
  isNew: boolean;
  distanceUnit: DistanceUnit;
  onSave: (e: Entry) => void;
  onRemove?: () => void;
};

/** Minutes, effort (talk test), optional distance and heart rate, with a live estimate. */
export function EntryEditor({ profile, initial, isNew, distanceUnit, onSave, onRemove }: Props) {
  const { c } = useTheme();
  const [e, setE] = useState<Entry>(initial);
  const a = findActivity(e.activityId) ?? CUSTOM_ACTIVITY;
  const isCustom = a.id === CUSTOM_ACTIVITY.id;
  const b = entryBurn(profile, e);
  const set = (patch: Partial<Entry>) => setE((x) => ({ ...x, ...patch }));
  const pace = a.speed && e.distanceM ? paceSecondsPer(e.distanceM, e.minutes, metersPerUnit(distanceUnit)) : null;
  const speedUnit = distanceUnit === 'km' ? t('km/h') : t('mph');
  const canSave = e.minutes > 0 && (!isCustom || !!e.customName?.trim());

  return (
    <View style={{ gap: spacing.lg }}>
      {isCustom && !e.workoutId ? (
        <Input label={t('What did you do?')} value={e.customName ?? ''} onChangeText={(v) => set({ customName: v })} placeholder={t('e.g. Trampoline park')} />
      ) : null}

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Label style={{ flex: 1 }}>{t('Minutes')}</Label>
          <NumberCell decimal={false} value={e.minutes ? String(e.minutes) : ''} placeholder="0" accessibilityLabel={t('Minutes')} onChangeText={(v) => set({ minutes: Math.min(1440, Math.round(parseDecimal(v) ?? 0)) })} />
        </View>
        <ChipRow>
          {MINUTES.map((m) => (
            <Chip key={m} small label={t('{n} min', { n: m })} selected={e.minutes === m} onPress={() => set({ minutes: m })} />
          ))}
        </ChipRow>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Label>{t('How hard was it?')}</Label>
        {INTENSITIES.map((i) => {
          const on = e.intensity === i;
          return (
            <PressableScale
              key={i}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => set({ intensity: i })}
              style={{ padding: spacing.md, borderRadius: radius.md, backgroundColor: on ? c.text : c.surfaceRaised, opacity: b.method === 'met' || on ? 1 : 0.6 }}>
              <Text weight="semibold" color={on ? 'bg' : 'text'}>
                {intensityLabel(i)}
              </Text>
              <Text size="xs" color={on ? 'bg' : 'textSecondary'}>
                {intensityHint(i)}
              </Text>
            </PressableScale>
          );
        })}
        {b.method !== 'met' ? (
          <Text size="xs" color="textSecondary">
            {b.method === 'hr' ? t('Your heart rate decides the effort, so this choice is not used.') : t('Your speed decides the effort, so this choice is not used.')}
          </Text>
        ) : null}
      </View>

      {a.speed ? (
        <View style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Label style={{ flex: 1 }}>{t('Distance (optional)')}</Label>
            <NumberCell
              width={88}
              value={e.distanceM ? trimNumber(distanceToDisplay(e.distanceM, distanceUnit), 2) : ''}
              placeholder="0"
              accessibilityLabel={t('Distance (optional)')}
              onChangeText={(v) => {
                const n = parseDecimal(v);
                set({ distanceM: n && n > 0 ? distanceFromDisplay(Math.min(n, 500), distanceUnit) : null });
              }}
            />
            <Text size="sm" color="textSecondary">
              {distanceUnit}
            </Text>
          </View>
          <Text size="xs" color="textSecondary">
            {b.speedKmh !== null
              ? a.speed === 'cycle'
                ? t('Average speed {speed} {unit}', { speed: trimNumber(distanceUnit === 'km' ? b.speedKmh : b.speedKmh / 1.609344, 1), unit: speedUnit })
                : t('Pace {pace} per {unit}', { pace: pace ? formatDuration(pace) : '—', unit: distanceUnit })
              : t('Add the distance and your speed sets the effort, which is more accurate.')}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Label style={{ flex: 1 }}>{t('Average heart rate (optional)')}</Label>
          <NumberCell
            width={88}
            decimal={false}
            value={e.heartRate ? String(e.heartRate) : ''}
            placeholder="—"
            accessibilityLabel={t('Average heart rate (optional)')}
            onChangeText={(v) => set({ heartRate: Math.round(parseDecimal(v) ?? 0) || null })}
          />
          <Text size="sm" color="textSecondary">
            {t('bpm')}
          </Text>
        </View>
        <Text size="xs" color={e.heartRate && !usableHeartRate(e.heartRate) ? 'warning' : 'textSecondary'}>
          {e.heartRate && !usableHeartRate(e.heartRate)
            ? t('Works between {min} and {max} bpm, so it is not used.', { min: HR_MIN, max: HR_MAX })
            : t('From a watch or chest strap. Uses a formula with your age, sex and weight.')}
        </Text>
      </View>

      <View style={{ backgroundColor: c.caloriesSoft, borderRadius: radius.md, padding: spacing.lg, gap: spacing.xs }}>
        <Text size="sm" color="textSecondary">
          {entryName({ ...e, customName: e.customName || undefined })}
        </Text>
        <Num value={`≈ ${groupNumber(b.net)}`} unit="kcal" size="xl" />
        <Text size="xs" color="textSecondary">
          {t('On top of resting · {gross} kcal in total for those {min} min', { gross: groupNumber(b.gross), min: e.minutes })}
        </Text>
      </View>

      <Button title={isNew ? t('Add') : t('Save')} icon={isNew ? 'plus' : 'check'} large disabled={!canSave} onPress={() => onSave({ ...e, customName: e.customName?.trim() || undefined })} />
      {onRemove ? <Button title={e.workoutId ? t('Leave out of this estimate') : t('Remove')} variant="ghost" icon="trash" onPress={onRemove} /> : null}
    </View>
  );
}
