import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Label, Screen, Text } from '@/components';
import { saveMeasurements, useMeasurements } from '@/features/body/api';
import { hasAnyValue } from '@/features/body/logic/measurements';
import { MEASURES, type MeasureKey } from '@/features/body/types';
import { formatDayLabel, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { lengthFromDisplay, lengthToDisplay, lengthUnitFor, parseDecimal, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { localeTag, t } from '@/lib/i18n';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { router } from '@/lib/nav';

/** Log body measurements for a date (all optional). Pre-fills that date's existing values. */
export default function LogMeasurements() {
  const params = useLocalSearchParams<{ date?: string }>();
  const unit = lengthUnitFor(useSettings((s) => s.units.weight));
  const q = useMeasurements();
  const [date, setDate] = useState(params.date ?? today());
  const [pick, setPick] = useState(false);
  const existing = useMemo(() => (q.data ?? []).find((r) => r.date === date), [q.data, date]);
  const initial = useMemo(() => {
    const out: Partial<Record<MeasureKey, string>> = {};
    for (const m of MEASURES) {
      const v = existing?.[m.key];
      out[m.key] = v === null || v === undefined ? '' : trimNumber(m.kind === 'length' ? lengthToDisplay(Number(v), unit) : Number(v), 1);
    }
    return out;
  }, [existing, unit]);
  const [text, setText] = useState<Partial<Record<MeasureKey, string>>>({});
  const value = (k: MeasureKey) => text[k] ?? initial[k] ?? '';

  const saving = useRef(false);
  const submit = () => {
    if (saving.current) return;
    const values: Partial<Record<MeasureKey, number | null>> = {};
    for (const m of MEASURES) {
      const raw = value(m.key);
      if (raw.trim() === '') {
        values[m.key] = null;
        continue;
      }
      const n = parseDecimal(raw);
      if (n === null || n <= 0 || (m.kind === 'percent' && n > 100)) return toast.error(t('Check {what}', { what: m.label.toLocaleLowerCase(localeTag()) }));
      values[m.key] = m.kind === 'length' ? lengthFromDisplay(n, unit) : n;
    }
    if (!hasAnyValue(values) && !existing) return toast.error(t('Enter at least one measurement'));
    saving.current = true;
    saveMeasurements(date, values, q.data ?? []);
    haptic.success();
    toast.success(t('Measurements saved for {day}', { day: formatDayLabel(date) }));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Log measurements') }} />
      <Screen footer={<View style={{ padding: spacing.lg }}><Button title={t('Save')} icon="check" large onPress={submit} /></View>}>
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('Date')}</Label>
          <Button title={formatDayLabel(date)} icon="calendar" variant="secondary" onPress={() => setPick(true)} />
          {existing ? (
            <Text size="xs" color="textSecondary">
              {t('Editing the entry for this date — clear a field to remove it.')}
            </Text>
          ) : null}
        </Card>
        <Card style={{ gap: spacing.md }}>
          <Text size="sm" color="textSecondary">
            {t('All optional — fill in what you measured. Measure in the morning, tape snug but not tight.')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            {MEASURES.map((m) => (
              <View key={m.key} style={{ width: '47%', flexGrow: 1 }}>
                <Input
                  label={m.label}
                  value={value(m.key)}
                  onChangeText={(tv) => setText((s) => ({ ...s, [m.key]: tv }))}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  suffix={m.kind === 'length' ? unit : '%'}
                />
              </View>
            ))}
          </View>
        </Card>
      </Screen>
      <DayPickerSheet
        visible={pick}
        value={date}
        onSelect={(d) => {
          setDate(d);
          setText({});
        }}
        onClose={() => setPick(false)}
      />
    </>
  );
}
