import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Avatar, Card, Chip, Divider, Enter, Icon, IconButton, ListItem, TabScreen, Text } from '@/components';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { dailyWeights, weightChange } from '@/features/diet/logic/weight';
import { useDietDay } from '@/features/diet/state/day';
import { CalorieHero } from '@/features/today/components/CalorieHero';
import { LogMealCard } from '@/features/today/components/LogMealCard';
import { WaterTodayCard, WeightTodayCard } from '@/features/today/components/TodayCards';
import { WeekStrip } from '@/features/today/components/WeekStrip';
import { StreaksCard } from '@/features/streaks/StreaksCard';
import { computeStreak, displayName, foodLoggedDays, greeting, initials, weekDays } from '@/features/today/logic/today';
import { useWorkouts } from '@/features/workouts/api/queries';
import { addDays, dowLong, formatDayLabel, fromDay, monthNameLong } from '@/lib/dates';
import { useToday } from '@/lib/useToday';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { icon, motion, spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

const STREAK_WINDOW = 120;

export default function Today() {
  // `picked` = a day the user tapped; otherwise follow today (also across midnight).
  const now = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? now;
  const setDay = (d: string) => setPicked(d === now ? null : d);
  const settings = useSettings();
  const email = useSession((s) => s.session?.user.email ?? '');
  const week = weekDays(day);
  const weekStart = week[0];
  const weekEnd = week[6];
  const from = addDays(now, -STREAK_WINDOW);

  const items = useEntryItems(day);
  const water = useWater(day);
  const streakItems = useEntryItems(from, now);
  const weekItems = useEntryItems(weekStart, weekEnd);
  const weigh = useWeighIns();
  const workouts = useWorkouts();
  const dayEntries = useEntries(day);

  const total = useMemo(() => sumMacros(items.data ?? []), [items.data]);
  const daily = useMemo(() => dailyWeights(weigh.data ?? []), [weigh.data]);
  const latest = useMemo(() => [...daily].reverse().find((w) => w.date <= day) ?? null, [daily, day]);
  const spark = useMemo(() => daily.filter((w) => w.date >= addDays(day, -30) && w.date <= day).map((w) => w.weight_kg), [daily, day]);
  const change7 = useMemo(() => weightChange(daily, 7, day), [daily, day]);

  // A day counts only when food was logged (calories > 0): water, weigh-ins or workouts alone don't.
  const streakSet = useMemo(() => foodLoggedDays(streakItems.data ?? []), [streakItems.data]);
  const weekSet = useMemo(() => foodLoggedDays(weekItems.data ?? []), [weekItems.data]);
  const streak = computeStreak(streakSet, now);
  const refresh = () => {
    void items.refetch();
    void water.refetch();
    void streakItems.refetch();
    void weigh.refetch();
    void workouts.refetch();
    void dayEntries.refetch();
  };

  const name = displayName(settings.name, email);
  const date = fromDay(day);
  const header = (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Pressable
            onPress={() => router.push('/calendar')}
            hitSlop={spacing.sm}
            accessibilityRole="button"
            accessibilityLabel={t('Open calendar')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
            <Text size="sm" weight="medium" color="textSecondary">
              {dowLong(date.getDay())}, {date.getDate()} {monthNameLong(date.getMonth())}
            </Text>
            <Icon name="chevron-down" size={icon.sm} tone="textSecondary" />
          </Pressable>
          <Text size="xl" weight="semibold" numberOfLines={2}>
            {greeting(new Date().getHours())}
            {name ? `, ${name}` : ''}
          </Text>
        </View>
        <Avatar initials={initials(settings.name, email)} size={44} onPress={() => router.push('/profile')} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="flame" size={icon.sm} tone={streak ? 'warning' : 'textMuted'} />
        <Text size="sm" weight="medium" color={streak ? 'text' : 'textSecondary'} style={{ flex: 1 }} numberOfLines={1}>
          {streak ? t('{n}-day streak', { n: streak }) : t('No streak yet')}
        </Text>
        {day !== now ? <Chip small label={t('Today')} onPress={() => setDay(now)} /> : null}
        <IconButton icon="calendar" color="textSecondary" onPress={() => router.push('/calendar')} label={t('Calendar')} />
      </View>
      <WeekStrip days={week} selected={day} logged={weekSet} onSelect={setDay} onLongPress={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })} />
    </View>
  );

  return (
    <>
      <TabScreen title={t('Today')} header={header} onRefresh={refresh} refreshing={items.isRefetching}>
        {day !== now ? (
          <Text size="sm" weight="medium" color="textSecondary">
            {t('Showing {day}', { day: formatDayLabel(day) })}
          </Text>
        ) : null}
        <CalorieHero
          enterIndex={0}
          total={total}
          targets={settings.targets}
          onPress={() => {
            useDietDay.getState().setDay(day);
            router.navigate('/diet');
          }}
        />
        <LogMealCard day={day} entries={dayEntries.data ?? []} items={items.data ?? []} />
        <WaterTodayCard enterIndex={2} day={day} logs={water.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
        <WeightTodayCard enterIndex={3} latest={latest} change7={change7} spark={spark} unit={settings.units.weight} />
        {day === now ? <StreaksCard /> : null}
        <Enter index={4}>
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            <ListItem icon="clipboard-check" title={t('Weekly check-in')} subtitle={t('Weight trend, food, training and habits for the week')} onPress={() => router.push('/checkin')} />
            <Divider inset />
            <ListItem icon="flame" title={t('Calories burned')} subtitle={t('Estimate today\'s burn from steps, workouts and activities')} onPress={() => router.push('/burn')} />
            <Divider inset />
            <ListItem icon="sparkles" iconTone="accent" title={t('Ask AI about your progress')} subtitle={t('Send your gym, diet or all data for a day, week, month or any period')} onPress={() => router.push('/ask-ai')} />
          </Card>
        </Enter>
      </TabScreen>
    </>
  );
}
