import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Divider, IconButton, Input, Label, LineChart, ListItem, Screen, Segmented, Text } from '@/components';
import { AddDrinkSheet } from '@/features/drinks/components/AddDrinkSheet';
import { deleteDrink, drinkRow, saveDrink, useDrinkLogs, type DrinkInput } from '@/features/drinks/api';
import { standardDrinks } from '@/features/drinks/logic/calc';
import { DRIVING_LIMIT, promille, type Sex } from '@/features/drinks/logic/promille';
import { useNow } from '@/features/drinks/useNow';
import { usePromilleBase } from '@/features/drinks/usePromilleBase';
import { useEntryItems } from '@/features/diet/api/queries';
import type { DrinkLogRow } from '@/lib/db-types';
import { addDays, formatTime, today } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { useSettings } from '@/lib/settings';
import { formatWeight, parseDecimal, trimNumber, weightFromDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { cmp } from '@/lib/order';

type Added = { row: DrinkLogRow; input: DrinkInput };

/**
 * Blood alcohol estimate (Widmark) from the alcohol logged in the last 24 h. Drinks added or
 * removed here are only a "what if" until Save; leaving the page without saving changes nothing.
 */
export default function PromilleScreen() {
  const q = useDrinkLogs();
  const items = useEntryItems(addDays(today(), -1), today());
  const base = usePromilleBase();
  const weightUnit = useSettings((s) => s.units.weight);
  const now = useNow(30_000);
  const [added, setAdded] = useState<Added[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [sexPick, setSexPick] = useState<Exclude<Sex, null>>('male');
  const [weightText, setWeightText] = useState('');

  const since = now - 24 * 3_600_000;
  const saved = (q.data ?? []).filter((r) => Number(r.alcohol_g) > 0 && Date.parse(r.logged_at) > since);
  const shown = [...saved.filter((r) => !removed.includes(r.id)).map((row) => ({ row, isNew: false })), ...added.map((a) => ({ row: a.row, isNew: true }))].sort(
    (a, b) => cmp(a.row.logged_at, b.row.logged_at),
  );
  const dirty = added.length > 0 || removed.length > 0;

  const typedKg = weightText.trim() ? weightFromDisplay(parseDecimal(weightText) ?? NaN, weightUnit) : null;
  const weightKg = typedKg && typedKg >= 30 && typedKg <= 300 ? typedKg : base.weightKg;
  const sex: Sex = base.sex ?? sexPick;
  const result = weightKg ? promille(shown.map((d) => ({ at: Date.parse(d.row.logged_at), grams: Number(d.row.alcohol_g) })), weightKg, sex, now) : null;

  const save = () => {
    for (const a of added) saveDrink(a.row, { toFoodLog: a.input.toFoodLog, macros: a.input.macros });
    for (const id of removed) {
      const row = saved.find((r) => r.id === id);
      if (row) deleteDrink(row, items.data ?? []);
    }
    setAdded([]);
    setRemoved([]);
    toast.success(t('Drinks saved'));
  };
  const resetAll = () => {
    setAdded([]);
    setRemoved([]);
  };

  const status = !result
    ? null
    : result.now <= 0 && !result.soberAt
      ? t('No alcohol in your blood by this estimate.')
      : [
          result.underLimitAt ? t('Under {limit} ‰ at about {time}', { limit: trimNumber(DRIVING_LIMIT, 1), time: formatTime(result.underLimitAt) }) : null,
          result.soberAt ? t('Back to 0 ‰ at about {time}', { time: formatTime(result.soberAt) }) : null,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <Screen
      footer={
        dirty ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
            <Text size="xs" color="textSecondary" style={{ flex: 1 }}>
              {t('Not saved yet')}
            </Text>
            <Button title={t('Reset')} variant="secondary" small onPress={resetAll} />
            <Button title={t('Save')} icon="check" small onPress={save} />
          </View>
        ) : null
      }>
      <Stack.Screen options={{ title: t('Blood alcohol') }} />
      <Card style={{ gap: spacing.sm, alignItems: 'center' }}>
        <Label>{t('Estimate now')}</Label>
        <Text size="display" weight="bold" color={result && result.now >= DRIVING_LIMIT ? 'danger' : 'text'}>
          {result ? `${trimNumber(result.now, 2)} ‰` : '–'}
        </Text>
        {result && result.peak > 0 ? (
          <Text size="sm" color="textSecondary" align="center">
            {t('Peak {p} ‰ at {time}', { p: trimNumber(result.peak, 2), time: result.peakAt ? formatTime(result.peakAt) : '' })}
          </Text>
        ) : null}
        {status ? (
          <Text size="sm" align="center">
            {status}
          </Text>
        ) : null}
        {!weightKg ? (
          <Text size="sm" color="warning" align="center">
            {t('Enter your weight below to see the estimate.')}
          </Text>
        ) : null}
      </Card>

      {result && result.curve.length > 1 ? (
        <Card>
          <LineChart
            height={160}
            series={[
              { points: result.curve.map((p) => ({ x: p.t, y: p.promille })), color: 'calories', smooth: true },
              { points: [{ x: result.curve[0].t, y: DRIVING_LIMIT }, { x: result.curve[result.curve.length - 1].t, y: DRIVING_LIMIT }], color: 'textMuted', dashed: true, width: 1 },
            ]}
            markers={now >= result.curve[0].t && now <= result.curve[result.curve.length - 1].t ? [{ x: now, label: t('Now') }] : undefined}
            formatY={(v) => trimNumber(v, 1)}
            formatX={(v) => formatTime(v)}
            formatTooltip={(p) => `${formatTime(p.x)} · ${trimNumber(p.y, 2)} ‰`}
          />
        </Card>
      ) : null}

      <Card padded={false}>
        <View style={{ padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xs }}>
          <Text weight="semibold">{t('Drinks in the last 24 hours')}</Text>
          <Text size="xs" color="textSecondary">
            {t('Add or remove drinks to see "what if". Nothing changes in your log until you tap Save.')}
          </Text>
        </View>
        {shown.length === 0 ? (
          <Text color="textSecondary" style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>
            {t('No alcohol logged.')}
          </Text>
        ) : (
          shown.map((d, i) => (
            <View key={d.row.id}>
              {i > 0 ? <Divider inset /> : null}
              <ListItem
                icon="wine"
                title={d.row.name || t('Alcohol')}
                subtitle={[formatTime(d.row.logged_at), t('{n} std', { n: trimNumber(standardDrinks(Number(d.row.alcohol_g)), 1) }), d.isNew ? t('not saved') : null].filter(Boolean).join(' · ')}
                right={
                  <IconButton
                    icon="x"
                    label={t('Remove')}
                    onPress={() => (d.isNew ? setAdded(added.filter((a) => a.row.id !== d.row.id)) : setRemoved([...removed, d.row.id]))}
                  />
                }
              />
            </View>
          ))
        )}
        {removed.length ? (
          <Button title={t('Undo removals')} variant="ghost" small onPress={() => setRemoved([])} />
        ) : null}
        <View style={{ padding: spacing.lg, paddingTop: spacing.sm }}>
          <Button title={t('Add a drink')} icon="plus" variant="secondary" onPress={() => setAdding(true)} />
        </View>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Text weight="semibold">{t('About you')}</Text>
        {base.sex ? null : (
          <Segmented
            options={[
              { value: 'male', label: t('Male') },
              { value: 'female', label: t('Female') },
            ]}
            value={sexPick}
            onChange={setSexPick}
          />
        )}
        <Input
          label={t('Weight')}
          value={weightText}
          onChangeText={setWeightText}
          keyboardType="decimal-pad"
          suffix={weightUnit}
          placeholder={base.weightKg ? formatWeight(base.weightKg, weightUnit) : '–'}
        />
        <Text size="xs" color="textSecondary">
          {base.weightKg ? t('Uses your latest weigh-in; type another weight to try it (not saved).') : t('Not saved; log a weigh-in to fill it in.')}
        </Text>
      </Card>

      <Text size="xs" color="textMuted">
        {t(
          'An estimate with the Widmark formula (0.15 ‰ broken down per hour). Real levels vary a lot with food, health, medicines and how fast you drank. Never use it to decide whether you can drive: if you drank, do not drive.',
        )}
      </Text>

      <AddDrinkSheet
        visible={adding}
        initialKind="alcohol"
        onClose={() => setAdding(false)}
        onAdd={(input) => setAdded([...added, { row: drinkRow(input), input }])}
      />
    </Screen>
  );
}
