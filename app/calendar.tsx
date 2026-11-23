import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, IconButton, MetricTile, MonthGrid, Screen, Text } from '@/components';
import { monthBounds, shiftMonth } from '@/features/calendar/logic/calendar';
import { markerDots, useCalendarData } from '@/features/calendar/useCalendarData';
import { monthNameLong, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { t } from '@/lib/i18n';

function LegendDot({ color, label }: { color: keyof ColorTokens; label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ width: spacing.sm, height: spacing.sm, borderRadius: radius.pill, backgroundColor: c[color] }} />
      <Text size="xs" color="textSecondary">
        {label}
      </Text>
    </View>
  );
}

/** Month calendar of workouts, food and body logs. Tap a day for everything that happened. */
export default function CalendarScreen() {
  const unit = useSettings((s) => s.units.weight);
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [start, end] = monthBounds(ym.y, ym.m);
  const { markers, summary } = useCalendarData(start, end);
  const shift = (n: number) => setYm(shiftMonth(ym.y, ym.m, n));
  const isCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const wc = summary.weightChangeKg;
  return (
    <>
      <Stack.Screen
        options={{
          title: t('Calendar'),
          headerRight: () => (isCurrent ? null : <Button title={t('Today')} small variant="secondary" onPress={() => setYm({ y: now.getFullYear(), m: now.getMonth() })} />),
        }}
      />
      <Screen>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <MetricTile label={t('Workouts')} value={String(summary.workouts)} />
          <MetricTile label={t('On target')} value={`${summary.daysOnTarget}/${summary.loggedDays}`} sub={t('kcal days')} />
          <MetricTile label={t('Weight')} value={wc === null ? '—' : `${wc > 0 ? '+' : ''}${trimNumber(weightToDisplay(wc, unit), 1)}`} unit={wc === null ? undefined : unit} />
        </View>
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconButton icon="chevron-left" onPress={() => shift(-1)} label={t('Previous month')} />
            <Text size="lg" weight="bold" align="center" style={{ flex: 1 }}>
              {monthNameLong(ym.m)} {ym.y}
            </Text>
            <IconButton icon="chevron-right" onPress={() => shift(1)} label={t('Next month')} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md }}>
            <LegendDot color="workouts" label={t('Workout')} />
            <LegendDot color="success" label={t('On target')} />
            <LegendDot color="warning" label={t('Over/under')} />
            <LegendDot color="textSecondary" label={t('Weigh-in / body')} />
          </View>
          <MonthGrid
            year={ym.y}
            month={ym.m}
            selected={today()}
            onShift={shift}
            cellHeight={52}
            dots={(d) => markerDots(markers.get(d))}
            onSelect={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })}
          />
          <Text size="xs" color="textMuted" align="center">
            {t('Tap a day to see or log anything · swipe to change month')}
          </Text>
        </Card>
      </Screen>
    </>
  );
}
