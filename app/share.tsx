import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type Svg from 'react-native-svg';

import { Button, Card, Chip, IconButton, Label, Screen, Segmented, Text } from '@/components';
import { useDayFlags } from '@/features/diet/api/dayFlags';
import { useEntryItems, useWater, useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { useGoals } from '@/features/goals/useGoals';
import { buildRecap } from '@/features/recap/logic';
import { shareCardImage } from '@/features/share/api';
import { MAX_STATS, parseStats, periodLabel, sharePeriod, shiftEnd, STAT_KEYS, STAT_LABEL, statTiles, toggleStat, type ShareKind } from '@/features/share/logic';
import { ShareCardSvg } from '@/features/share/ShareCardSvg';
import { useStreaks } from '@/features/streaks/useStreaks';
import { displayName } from '@/features/today/logic/today';
import { useSetsBetween, useWorkouts } from '@/features/workouts/api/queries';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { t } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { useToday } from '@/lib/useToday';
import { radius, spacing, useTheme } from '@/theme';

const CARD_ID = 'kubat-share-card';

/** Share your progress as an image: pick the period, the stats (up to 8) and light / dark. */
export default function ShareScreen() {
  const params = useLocalSearchParams<{ kind?: string; stats?: string; end?: string }>();
  const today = useToday();
  const { dark: appDark, c } = useTheme();
  const [kind, setKind] = useState<ShareKind>(params.kind === 'day' || params.kind === 'month' || params.kind === 'year' ? params.kind : 'week');
  const [end, setEnd] = useState(params.end && /^\d{4}-\d{2}-\d{2}$/.test(params.end) && params.end <= today ? params.end : today);
  const [stats, setStats] = useState(() => parseStats(params.stats));
  const [dark, setDark] = useState(appDark);
  const [showName, setShowName] = useState(true);
  const [busy, setBusy] = useState(false);
  const [width, setWidth] = useState(0);
  const svg = useRef<Svg>(null);

  const range = sharePeriod(kind, end);
  const units = useSettings((s) => s.units);
  const settingsName = useSettings((s) => s.name);
  const email = useSession((s) => s.session?.user.email ?? '');
  const goals = useGoals();
  const workouts = useWorkouts();
  const sets = useSetsBetween(range.start, range.end);
  const items = useEntryItems(range.start, range.end);
  const water = useWater(range.start, range.end);
  const weigh = useWeighIns();
  const { partial } = useDayFlags();
  const { byId } = useExerciseLibrary();
  const streak = useStreaks().find((s) => s.key === 'food')?.current ?? 0;

  const recap = useMemo(
    () =>
      buildRecap({
        start: range.start,
        end: range.end,
        workouts: workouts.data ?? [],
        sets: sets.data ?? [],
        items: items.data ?? [],
        water: water.data ?? [],
        weights: dailyWeights(weigh.data ?? []),
        calorieGoal: goals.calories,
        tolerance: goals.onTarget,
        partial,
      }),
    [range.start, range.end, workouts.data, sets.data, items.data, water.data, weigh.data, goals.calories, goals.onTarget, partial],
  );
  const tiles = statTiles(stats, { recap, streak, units, exerciseName: (id) => byId.get(id)?.name ?? id });
  const name = showName ? displayName(settingsName, email) : '';

  const share = async () => {
    setBusy(true);
    try {
      const r = await shareCardImage(svg.current, CARD_ID);
      if (r === 'downloaded') toast.success(t('Image downloaded'));
      if (r === 'failed') toast.error(t('Could not create the image'));
    } catch {
      toast.error(t('Could not create the image'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('Share progress') }} />
      <Segmented<ShareKind>
        value={kind}
        onChange={setKind}
        options={[
          { value: 'day', label: t('Day') },
          { value: 'week', label: t('Week') },
          { value: 'month', label: t('Month') },
          { value: 'year', label: t('Year') },
        ]}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-left" label={t('Previous')} onPress={() => setEnd(shiftEnd(kind, end, -1))} />
        <Text weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
          {periodLabel(kind, range)}
        </Text>
        <IconButton icon="chevron-right" label={t('Next')} disabled={end >= today} onPress={() => setEnd(shiftEnd(kind, end, 1) > today ? today : shiftEnd(kind, end, 1))} />
      </View>

      <View nativeID={CARD_ID} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.border }}>
        {width > 0 ? (
          <ShareCardSvg ref={svg} width={width - 2} dark={dark} title={periodLabel(kind, range)} name={name} tiles={tiles} footer={t('Tracked with Kubat')} />
        ) : null}
      </View>

      <Button title={t('Share image')} icon="share-2" large loading={busy} disabled={!tiles.length} onPress={share} />

      <Card style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Label>{t('What to show (up to {n})', { n: MAX_STATS })}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {STAT_KEYS.map((k) => (
              <Chip key={k} small label={t(STAT_LABEL[k])} selected={stats.includes(k)} onPress={() => setStats(toggleStat(stats, k))} />
            ))}
          </View>
        </View>
        <View style={{ gap: spacing.xs }}>
          <Label>{t('Look')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Chip small label={t('Light')} selected={!dark} onPress={() => setDark(false)} />
            <Chip small label={t('Dark')} selected={dark} onPress={() => setDark(true)} />
            <Chip small label={t('Show my name')} selected={showName} onPress={() => setShowName(!showName)} />
          </View>
        </View>
        <Text size="xs" color="textMuted">
          {t('The image is made on your device. Kubat only shares it where you choose.')}
        </Text>
      </Card>
    </Screen>
  );
}
