import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar, Card, Chip, Enter, IconButton, ListItem, TabScreen, Text } from '@/components';
import { useEntries, useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { dailyWeights, weightChange } from '@/features/diet/logic/weight';
import { useDietDay } from '@/features/diet/state/day';
import { CalorieHero } from '@/features/today/components/CalorieHero';
import { WaterTodayCard, WeightTodayCard, WorkoutTodayCard } from '@/features/today/components/TodayCards';
import { WeekStrip } from '@/features/today/components/WeekStrip';
import { computeStreak, dayOfIso, displayName, greeting, initials, loggedDaySet, suggestTemplate, weekDays } from '@/features/today/logic/today';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { addDays, formatDayLabel, fromDay, monthName, startOfWeek } from '@/lib/dates';
import { useToday } from '@/lib/useToday';
import { FEATURES } from '@/lib/features';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { radius, spacing, useTheme } from '@/theme';

const STREAK_WINDOW = 120;
const FULL_DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Today() {
  const { c } = useTheme();
  // `picked` = a day the user tapped; otherwise follow today (also across midnight).
  const t = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? t;
  const setDay = (d: string) => setPicked(d === t ? null : d);
  const settings = useSettings();
  const email = useSession((s) => s.session?.user.email ?? '');
  const week = weekDays(day);
  const weekStart = week[0];
  const weekEnd = week[6];
  const from = addDays(t, -STREAK_WINDOW);

  const items = useEntryItems(day);
  const water = useWater(day);
  const streakEntries = useEntries(from, t);
  const streakWater = useWater(from, t);
  const weekEntries = useEntries(weekStart, weekEnd);
  const weekWater = useWater(weekStart, weekEnd);
  const weigh = useWeighIns();
  const workouts = useWorkouts();
  const templates = useTemplates();
  const tplRows = useTemplateExercises();
  const active = useActiveWorkout((s) => s.workout);

  const total = useMemo(() => sumMacros(items.data ?? []), [items.data]);
  const daily = useMemo(() => dailyWeights(weigh.data ?? []), [weigh.data]);
  const latest = useMemo(() => [...daily].reverse().find((w) => w.date <= day) ?? null, [daily, day]);
  const spark = useMemo(() => daily.filter((w) => w.date >= addDays(day, -30) && w.date <= day).map((w) => w.weight_kg), [daily, day]);
  const change7 = useMemo(() => weightChange(daily, 7, day), [daily, day]);

  const streakSet = useMemo(
    () =>
      loggedDaySet([
        { dates: (streakEntries.data ?? []).map((e) => e.date) },
        { dates: (streakWater.data ?? []).map((w) => w.date) },
        { dates: daily.map((w) => w.date) },
        { isoTimes: (workouts.data ?? []).map((w) => w.started_at) },
      ]),
    [streakEntries.data, streakWater.data, daily, workouts.data],
  );
  const weekSet = useMemo(
    () =>
      loggedDaySet([
        { dates: (weekEntries.data ?? []).map((e) => e.date) },
        { dates: (weekWater.data ?? []).map((w) => w.date) },
        { dates: daily.filter((w) => w.date >= weekStart && w.date <= weekEnd).map((w) => w.date) },
        { isoTimes: (workouts.data ?? []).map((w) => w.started_at) },
      ]),
    [weekEntries.data, weekWater.data, daily, workouts.data, weekStart, weekEnd],
  );
  const streak = computeStreak(streakSet, t);
  const thisWeek = startOfWeek(t);
  const weekCount = (workouts.data ?? []).filter((w) => {
    const d = dayOfIso(w.started_at);
    return d >= thisWeek && d <= addDays(thisWeek, 6);
  }).length;
  const suggestion = suggestTemplate(templates.data ?? []);

  const refresh = () => {
    void items.refetch();
    void water.refetch();
    void streakEntries.refetch();
    void weigh.refetch();
    void workouts.refetch();
    void templates.refetch();
  };

  const name = displayName(settings.name, email);
  const date = fromDay(day);
  const header = (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Pressable onPress={() => router.push('/calendar')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Open calendar" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text size="sm" weight="semibold" color="textSecondary">
              {FULL_DOW[date.getDay()]}, {date.getDate()} {monthName(date.getMonth())}
            </Text>
            <Ionicons name="chevron-down" size={14} color={c.textSecondary} />
          </Pressable>
          <Text size={name.length > 9 ? 'xl' : 'xxl'} weight="heavy" numberOfLines={2}>
            {greeting(new Date().getHours())}
            {name ? `, ${name}` : ''}
          </Text>
        </View>
        <Avatar initials={initials(settings.name, email)} size={44} onPress={() => router.push('/profile')} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: spacing.md,
            height: 32,
            borderRadius: radius.pill,
            backgroundColor: streak ? c.accentSoft : c.surface,
            borderWidth: 1,
            borderColor: streak ? c.accent : c.border,
          }}>
          <Ionicons name="flame" size={16} color={streak ? c.warning : c.textMuted} />
          <Text size="sm" weight="bold" color={streak ? 'text' : 'textSecondary'}>
            {streak ? `${streak}-day streak` : 'Start a streak today'}
          </Text>
        </View>
        {day !== t ? <Chip small label="Back to today" onPress={() => setDay(t)} /> : null}
        <View style={{ flex: 1 }} />
        <IconButton icon="calendar-outline" soft size={20} onPress={() => router.push('/calendar')} label="Calendar" />
      </View>
      <WeekStrip days={week} selected={day} logged={weekSet} onSelect={setDay} onLongPress={(d) => router.push({ pathname: '/day/[date]', params: { date: d } })} />
    </View>
  );

  return (
    <>
      <TabScreen title="Today" header={header} onRefresh={refresh} refreshing={items.isRefetching}>
        {day !== t ? (
          <Text size="sm" weight="semibold" color="textSecondary">
            Showing {formatDayLabel(day)}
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
        <WorkoutTodayCard enterIndex={1} active={active} suggestion={suggestion} rows={tplRows.data ?? []} weekCount={weekCount} />
        <WaterTodayCard enterIndex={2} day={day} logs={water.data ?? []} goalMl={settings.waterGoalMl} unit={settings.units.water} />
        <WeightTodayCard enterIndex={3} latest={latest} change7={change7} spark={spark} unit={settings.units.weight} />
        {FEATURES.runs ? (
          <Enter index={4}>
            <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
              <ListItem icon="walk-outline" title="Runs & walks" subtitle="GPS tracking, routes and splits" onPress={() => router.push('/run')} />
            </Card>
          </Enter>
        ) : null}
      </TabScreen>
    </>
  );
}
