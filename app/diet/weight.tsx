import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, IconButton, Input, Label, Legend, LineChart, ListItem, Odometer, Row, Screen, Segmented, SkeletonList, Text, TrendArrow } from '@/components';
import { haptic } from '@/lib/haptics';
import { useCreatineMarker } from '@/features/creatine/useCreatineMarker';
import { WeighInTip } from '@/features/body/components/WeighInTip';
import { DailyReminderRow, REMINDERS_SUPPORTED, WeighReminderOffer } from '@/features/reminders/components';
import { shouldOfferWeighReminder } from '@/features/reminders/logic';
import { deleteWeight, logWeight } from '@/features/diet/api/mutations';
import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights, movingAverage, weightChange } from '@/features/diet/logic/weight';
import { emaTrend } from '@/features/tdee/logic';
import { confirm } from '@/lib/confirm';
import { addDays, formatDayLabel, formatShortDate, fromDay, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';

type RangeKey = '30' | '90' | '365' | 'all';

export default function WeightScreen() {
  const unit = useSettings((s) => s.units.weight);
  const goal = useSettings((s) => s.body.goal);
  const q = useWeighIns();
  const params = useLocalSearchParams<{ date?: string }>();
  const [date, setDate] = useState(params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today());
  const [value, setValue] = useState('');
  const [pick, setPick] = useState(false);
  const [offer, setOffer] = useState(false);
  const [range, setRange] = useState<RangeKey>('90');

  const daily = useMemo(() => dailyWeights(q.data ?? []), [q.data]);
  const creatineMarker = useCreatineMarker();
  const ma = useMemo(() => movingAverage(daily), [daily]);
  const trend = useMemo(() => new Map(emaTrend(daily).map((p) => [p.date, p.weight_kg])), [daily]);
  const latestTrend = daily.length ? trend.get(daily[daily.length - 1].date) : undefined;
  const from = range === 'all' ? '0000' : addDays(today(), -Number(range));
  const toPts = (list: { date: string; weight_kg: number }[]) =>
    list.filter((p) => p.date >= from).map((p) => ({ x: fromDay(p.date).getTime(), y: weightToDisplay(p.weight_kg, unit) }));
  const week = weightChange(daily, 7);
  const month = weightChange(daily, 30);
  const fmtChange = (v: number | null) => (v === null ? '—' : `${v > 0 ? '+' : ''}${trimNumber(weightToDisplay(v, unit), 1)} ${unit}`);

  const submit = () => {
    const n = parseDecimal(value);
    if (!n || n <= 0) return toast.error(t('Enter a weight'));
    logWeight(date, weightFromDisplay(n, unit), q.data ?? []);
    haptic.success();
    setValue('');
    // First weigh-in(s): offer the daily reminder once (respects "Not now" / "Don't ask again").
    const st = useSettings.getState();
    if (shouldOfferWeighReminder(st.weighReminderAsk, st.weighReminderAskedOn, st.weighReminder.enabled, today())) setTimeout(() => setOffer(true), 900);
    toast.success(t('Logged {weight} for {day}', { weight: `${trimNumber(n, 1)} ${unit}`, day: formatDayLabel(date) }));
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Weight') }} />
      <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
        {daily.length ? (
          <Card style={{ gap: spacing.xs }}>
            <Label>{`${t('Current')} · ${formatDayLabel(daily[daily.length - 1].date)}`}</Label>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
              <Odometer value={weightToDisplay(daily[daily.length - 1].weight_kg, unit).toFixed(1)} size="display" />
              <Text size="lg" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
                {unit}
              </Text>
              <View style={{ flex: 1 }} />
              <View style={{ alignItems: 'center', paddingBottom: spacing.xs }}>
                <TrendArrow delta={week} good={goal === 'gain' ? 'up' : goal === 'lose' ? 'down' : 'none'} size={icon.lg} />
                <Text size="xs" color="textSecondary">
                  {fmtChange(week)} / 7d
                </Text>
              </View>
            </View>
            {latestTrend !== undefined ? (
              <Text size="sm" color="textSecondary">
                {t('Trend weight {weight}: smooths out day-to-day water swings', { weight: `${trimNumber(weightToDisplay(latestTrend, unit), 1)} ${unit}` })}
              </Text>
            ) : null}
          </Card>
        ) : null}
        <Card style={{ gap: spacing.md }}>
          <Row>
            <View style={{ flex: 1 }}>
              <Input value={value} onChangeText={setValue} keyboardType="decimal-pad" placeholder={t('Weight')} suffix={unit} onSubmitEditing={submit} />
            </View>
            <Button title={formatDayLabel(date)} variant="secondary" icon="calendar" onPress={() => setPick(true)} />
          </Row>
          <Button title={t('Log weight')} icon="plus" onPress={submit} />
          <WeighInTip compact />
        </Card>
        {REMINDERS_SUPPORTED ? (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            <DailyReminderRow kind="weighReminder" icon="bell" title={t('Daily weigh-in reminder')} />
          </Card>
        ) : null}
        <Row gap={spacing.md}>
          <Card style={{ flex: 1 }}>
            <Label>{t('7 days')}</Label>
            <Text size="lg" weight="bold">
              {fmtChange(week)}
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Label>{t('30 days')}</Label>
            <Text size="lg" weight="bold">
              {fmtChange(month)}
            </Text>
          </Card>
        </Row>
        <Card style={{ gap: spacing.md }}>
          <Segmented<RangeKey>
            value={range}
            onChange={setRange}
            options={[
              { value: '30', label: '1M' },
              { value: '90', label: '3M' },
              { value: '365', label: '1Y' },
              { value: 'all', label: t('All') },
            ]}
          />
          <LineChart
            markers={creatineMarker}
            series={[
              { points: toPts(daily), color: 'textMuted', dots: true, width: 1 },
              { points: toPts(ma), color: 'text' },
            ]}
            formatY={(v) => trimNumber(v, 1)}
            formatX={(x) => formatShortDate(new Date(x))}
          />
          <Legend items={[{ label: t('Weigh-ins'), color: 'textMuted' }, { label: t('7-day average'), color: 'text' }]} />
        </Card>
        {q.isLoading ? (
          <SkeletonList />
        ) : daily.length === 0 ? (
          <EmptyState icon="weight" title={t('No weigh-ins yet')} message={t('Log your weight a few times a week to see the trend.')} />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {[...(q.data ?? [])].reverse().slice(0, 60).map((w) => (
              <ListItem
                key={w.id}
                title={`${trimNumber(weightToDisplay(Number(w.weight_kg), unit), 1)} ${unit}`}
                subtitle={trend.has(w.date) ? `${formatDayLabel(w.date)} · ${t('trend {weight}', { weight: trimNumber(weightToDisplay(trend.get(w.date) ?? 0, unit), 1) })}` : formatDayLabel(w.date)}
                chevron={false}
                right={
                  <IconButton
                    icon="trash"
                    color="textSecondary"
                    size={18}
                    onPress={async () => (await confirm(t('Delete weigh-in?'))) && deleteWeight(w.id)}
                  />
                }
              />
            ))}
          </Card>
        )}
      </Screen>
      <DayPickerSheet visible={pick} value={date} onSelect={setDate} onClose={() => setPick(false)} />
      <WeighReminderOffer visible={offer} onClose={() => setOffer(false)} />
    </>
  );
}
