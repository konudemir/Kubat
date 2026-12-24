import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, IconButton, MetricTile, MonthGrid, Screen, Text } from '@/components';
import { monthBounds, shiftMonth } from '@/features/calendar/logic/calendar';
import { RingLegend } from '@/features/calendar/components/RingLegend';
import { useCalendarData } from '@/features/calendar/useCalendarData';
import { monthNameLong, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Month calendar of workouts, food and body logs. Tap a day for everything that happened. */
export default function CalendarScreen() {
  const unit = useSettings((s) => s.units.weight);
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [start, end] = monthBounds(ym.y, ym.m);
  const { ring, bodyDot, ringSummary, summary } = useCalendarData(start, end);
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
          <MetricTile label={t('Diet goals')} value={`${ringSummary.bothHit}/${ringSummary.loggedDays}`} sub={t('kcal + protein')} />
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
          <RingLegend />
          <MonthGrid
            year={ym.y}
            month={ym.m}
            selected={today()}
            onShift={shift}
            cellHeight={52}
            ring={ring}
            dots={bodyDot}
            onSelect={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })}
          />
          <Text size="xs" color="textMuted" align="center">
            {t('Small dot = weigh-in or measurement · tap a day to see or log anything')}
          </Text>
        </Card>
      </Screen>
    </>
  );
}
