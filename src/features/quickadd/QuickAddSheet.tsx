import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { EmptyState, Icon, ListItem, PressableScale, Rows, Sheet, Text, type IconName } from '@/components';
import { addWater, copyMeal } from '@/features/diet/api/mutations';
import { recentRange, useEntries, useEntryItems, useWater } from '@/features/diet/api/queries';
import { useMealDraft } from '@/features/diet/state/draft';
import { setCreatineTaken, useCreatineLogs } from '@/features/creatine/api';
import { CreatineSetupSheet } from '@/features/creatine/CreatineSetupSheet';
import { slotForTime } from '@/features/diet/types';
import { useTemplateExercises, useTemplates } from '@/features/workouts/api/queries';
import { resumeOrStartWorkout, startWorkout } from '@/features/workouts/start';
import { useActiveWorkout } from '@/features/workouts/state/active';
import { today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { useGoals } from '@/features/goals/useGoals';
import { toast } from '@/lib/toast';
import { formatWater, trimNumber } from '@/lib/units';
import { control, icon, radius, spacing, useTheme } from '@/theme';
import { t, tp } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { cmp } from '@/lib/order';

/** Large tile: neutral surface, icon in text color, title + one line. */
function Tile({ icon: name, title, subtitle, onPress }: { icon: IconName; title: string; subtitle?: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale
      haptics
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{ flex: 1, minHeight: control.lg * 2, borderRadius: radius.md, backgroundColor: c.surfaceRaised, padding: spacing.lg, justifyContent: 'space-between', gap: spacing.md }}>
      <Icon name={name} size={icon.lg} color={c.text} />
      <View>
        <Text weight="semibold" numberOfLines={1}>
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

/** "+" quick-add: start workout, log meal, weigh-in, creatine (tap = taken today), instant water. */
export function QuickAddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<'main' | 'templates'>('main');
  const units = useSettings((s) => s.units);
  const goals = useGoals();
  const waterGoal = goals.waterMl;
  const active = useActiveWorkout((s) => s.workout);
  const tv = today();
  const water = useWater(tv);
  const [from, to] = recentRange();
  const recent = useEntries(from, to);
  const recentItems = useEntryItems(from, to);
  const templates = useTemplates();
  const tplRows = useTemplateExercises();
  const creatine = useSettings((s) => s.creatine);
  const creatineLogs = useCreatineLogs();
  const creatineTaken = (creatineLogs.data ?? []).some((l) => l.date === tv);
  const [creatineSetup, setCreatineSetup] = useState(false);

  const lastMeal = useMemo(() => {
    const list = recent.data ?? [];
    return list.length ? [...list].sort((a, b) => cmp(b.logged_at, a.logged_at))[0] : null;
  }, [recent.data]);

  const close = () => {
    onClose();
    setTimeout(() => setMode('main'), 300);
  };
  const go = (fn: () => void) => {
    close();
    fn();
  };

  const waterMl = goals.waterSmallMl;
  const addGlass = () => {
    addWater(tv, waterMl);
    haptic.success();
    const total = (water.data ?? []).reduce((s, w) => s + Number(w.amount_ml), 0) + waterMl;
    toast.success(t('+{amount} water · {total} / {goal}', { amount: formatWater(waterMl, units.water), total: formatWater(total, units.water), goal: formatWater(waterGoal, units.water) }));
    close();
  };

  const logMeal = () =>
    go(() => {
      useMealDraft.getState().reset(tv, slotForTime());
      router.push('/diet/add');
    });

  const toggleCreatine = () => {
    if (!creatine.setupDone) {
      close();
      setTimeout(() => setCreatineSetup(true), 250);
      return;
    }
    setCreatineTaken(tv, !creatineTaken, creatine.doseG);
    if (creatineTaken) toast.info(t('Creatine undone for today'));
    else toast.success(`${t('Creatine taken')}${creatine.doseG ? ` · ${trimNumber(creatine.doseG, 1)} g` : ''}`);
    close();
  };

  const repeatLast = () => {
    if (!lastMeal) return;
    const slot = slotForTime();
    const mine = (recentItems.data ?? []).filter((i) => i.meal_entry_id === lastMeal.id);
    copyMeal(lastMeal, recentItems.data ?? [], tv, slot);
    haptic.success();
    toast.success(t('Logged {meal} · {kcal} kcal', { meal: lastMeal.title || t('meal'), kcal: Math.round(mine.reduce((s, i) => s + Number(i.calories), 0)) }));
    close();
  };

  return (
    <>
    <CreatineSetupSheet
      visible={creatineSetup}
      onClose={() => setCreatineSetup(false)}
      onSaved={(st) => {
        setCreatineTaken(tv, true, st.doseG);
        toast.success(t('Creatine taken today'));
      }}
    />
    <Sheet visible={visible} onClose={close} title={mode === 'main' ? t('Quick add') : t('Start from template')}>
      {mode === 'main' ? (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Tile icon="dumbbell" title={active ? t('Resume workout|tile') : t('Start workout|tile')} subtitle={active ? active.name : t('Empty session')} onPress={() => go(resumeOrStartWorkout)} />
            <Tile icon="utensils" title={t('Log meal')} subtitle={t('AI, my foods or by hand')} onPress={logMeal} />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Tile icon="weight" title={t('Weigh-in')} subtitle={t('Log today\'s weight')} onPress={() => go(() => router.push('/diet/weight'))} />
            <Tile icon="pill" title={t('Creatine')} subtitle={!creatine.setupDone ? t('Tap to set up') : creatineTaken ? t('Taken today · tap to undo') : t('Tap when taken')} onPress={toggleCreatine} />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Tile icon="droplet" title={t('Water +{amount}', { amount: formatWater(waterMl, units.water) })} subtitle={t('Logs instantly')} onPress={addGlass} />
            <Tile icon="coffee" title={t('Drink')} subtitle={t('Coffee, tea or alcohol')} onPress={() => go(() => router.push('/drinks'))} />
          </View>
          <Rows inset>
            {lastMeal ? <ListItem icon="repeat" title={t('Repeat last meal')} subtitle={lastMeal.title || t('Meal')} onPress={repeatLast} chevron={false} /> : null}
            <ListItem icon="list" title={t('Start from template')} onPress={() => setMode('templates')} />
            <ListItem icon="flame" title={t('Calories burned')} subtitle={t('Steps, workouts and activities')} onPress={() => go(() => router.push('/burn'))} />
          </Rows>
        </>
      ) : (
        <>
          {(templates.data ?? []).filter((tv) => !tv.archived_at).length === 0 ? (
            <EmptyState compact icon="list" title={t('No templates yet')} message={t('Create one in the Workouts tab.')} action={t('Go to Workouts')} onAction={() => go(() => router.navigate('/workouts'))} />
          ) : (
            (templates.data ?? []).filter((tv) => !tv.archived_at).map((tpl) => {
              const n = (tplRows.data ?? []).filter((r) => r.template_id === tpl.id).length;
              return (
                <ListItem
                  key={tpl.id}
                  icon="play"
                  title={tpl.name}
                  subtitle={tp(n, '{n} exercise', '{n} exercises')}
                  onPress={() => go(() => void startWorkout(tpl, tplRows.data ?? []))}
                />
              );
            })
          )}
          <ListItem icon="arrow-left" title={t('Back')} onPress={() => setMode('main')} chevron={false} />
        </>
      )}
    </Sheet>
    </>
  );
}
