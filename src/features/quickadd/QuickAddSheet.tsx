import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { EmptyState, ListItem, PressableScale, Sheet, Text } from '@/components';
import { addWater, copyMeal } from '@/features/diet/api/mutations';
import { recentRange, useEntries, useEntryItems, useWater } from '@/features/diet/api/queries';
import { useMealDraft } from '@/features/diet/state/draft';
import { slotForTime, SLOT_LABEL } from '@/features/diet/types';
import { useTemplateExercises, useTemplates } from '@/features/workouts/api/queries';
import { resumeOrStartWorkout, startWorkout } from '@/features/workouts/start';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { today } from '@/lib/dates';
import { FEATURES } from '@/lib/features';
import { floatChip } from '@/lib/floatChip';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { formatWater, waterFromDisplay } from '@/lib/units';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function Tile({ icon, title, subtitle, tint, onPress }: { icon: IconName; title: string; subtitle?: string; tint: keyof ColorTokens; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale
      haptics
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{ flex: 1, minHeight: 112, borderRadius: radius.card, backgroundColor: c.surfaceRaised, borderWidth: 1, borderColor: c.border, padding: spacing.lg, justifyContent: 'space-between' }}>
      <View style={{ width: 40, height: 40, borderRadius: radius.lg, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={22} color={c[tint]} />
      </View>
      <View>
        <Text weight="bold" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** "+" quick-add: start workout, log meal, weigh-in, instant water. */
export function QuickAddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<'main' | 'templates'>('main');
  const units = useSettings((s) => s.units);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const active = useActiveWorkout((s) => s.workout);
  const t = today();
  const water = useWater(t);
  const [from, to] = recentRange();
  const recent = useEntries(from, to);
  const recentItems = useEntryItems(from, to);
  const templates = useTemplates();
  const tplRows = useTemplateExercises();

  const lastMeal = useMemo(() => {
    const list = recent.data ?? [];
    return list.length ? [...list].sort((a, b) => b.logged_at.localeCompare(a.logged_at))[0] : null;
  }, [recent.data]);

  const close = () => {
    onClose();
    setTimeout(() => setMode('main'), 300);
  };
  const go = (fn: () => void) => {
    close();
    fn();
  };

  const waterMl = units.water === 'ml' ? 250 : waterFromDisplay(8, 'floz');
  const addGlass = () => {
    addWater(t, waterMl);
    haptic.success();
    const total = (water.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0) + waterMl;
    toast.success(`+${formatWater(waterMl, units.water)} water · ${formatWater(total, units.water)} / ${formatWater(waterGoal, units.water)}`);
    close();
  };

  const logMeal = () =>
    go(() => {
      useMealDraft.getState().reset(t, slotForTime());
      router.push('/diet/add');
    });

  const repeatLast = () => {
    if (!lastMeal) return;
    const slot = slotForTime();
    const mine = (recentItems.data ?? []).filter((i) => i.meal_entry_id === lastMeal.id);
    copyMeal(lastMeal, recentItems.data ?? [], t, slot);
    haptic.success();
    floatChip(`+${Math.round(mine.reduce((s, i) => s + Number(i.calories), 0))} kcal`);
    toast.success(`Logged “${lastMeal.title || 'Meal'}” to ${SLOT_LABEL[slot].toLowerCase()}`);
    close();
  };

  return (
    <Sheet visible={visible} onClose={close} title={mode === 'main' ? 'Quick add' : 'Start from template'}>
      {mode === 'main' ? (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Tile icon="barbell-outline" tint="accent" title={active ? 'Resume workout' : 'Start workout'} subtitle={active ? active.name : 'Empty session'} onPress={() => go(resumeOrStartWorkout)} />
            <Tile icon="restaurant-outline" tint="protein" title="Log meal" subtitle={SLOT_LABEL[slotForTime()]} onPress={logMeal} />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Tile icon="scale-outline" tint="fat" title="Weigh-in" subtitle="Log today's weight" onPress={() => go(() => router.push('/diet/weight'))} />
            <Tile icon="water-outline" tint="water" title={`Water +${formatWater(waterMl, units.water)}`} subtitle="Logs instantly" onPress={addGlass} />
          </View>
          <View style={{ gap: 0, marginTop: spacing.xs }}>
            {lastMeal ? <ListItem icon="repeat" tint="calories" title="Repeat last meal" subtitle={lastMeal.title || 'Meal'} onPress={repeatLast} chevron={false} /> : null}
            <ListItem icon="list-outline" title="Start from template" onPress={() => setMode('templates')} />
            {FEATURES.runs ? <ListItem icon="walk-outline" title="Start run" onPress={() => go(() => router.push('/run'))} /> : null}
          </View>
        </>
      ) : (
        <>
          {(templates.data ?? []).length === 0 ? (
            <EmptyState compact icon="list-outline" title="No templates yet" message="Create one in the Workouts tab." action="Go to Workouts" onAction={() => go(() => router.navigate('/workouts'))} />
          ) : (
            (templates.data ?? []).map((tpl) => {
              const n = (tplRows.data ?? []).filter((r) => r.template_id === tpl.id).length;
              return (
                <ListItem
                  key={tpl.id}
                  icon="play"
                  title={tpl.name}
                  subtitle={`${n} exercise${n === 1 ? '' : 's'}`}
                  onPress={() => go(() => void startWorkout(tpl, tplRows.data ?? []))}
                />
              );
            })
          )}
          <ListItem icon="arrow-back" tint="textSecondary" title="Back" onPress={() => setMode('main')} chevron={false} />
        </>
      )}
    </Sheet>
  );
}
