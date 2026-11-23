import { Stack } from 'expo-router';
import { Switch, View } from 'react-native';

import { Button, Card, IconButton, Label, Num, Screen, Segmented, Text } from '@/components';
import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { NumField } from '@/features/goals/components/NumField';
import { TargetsSection } from '@/features/goals/components/TargetsSection';
import { DEFAULT_ON_TARGET_PCT, defaultWaterButtons, recommendedWorkoutsPerWeek } from '@/features/goals/logic';
import { useGoals } from '@/features/goals/useGoals';
import { PACE_KG_PER_WEEK, type Goal, type Pace } from '@/features/onboarding/logic/plan';
import { useRecommendedPlan } from '@/features/profile/useRecommendedPlan';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, waterFromDisplay, waterToDisplay, weightFromDisplay, weightToDisplay } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import { MaintenanceCard } from '@/features/tdee/MaintenanceCard';
import { t } from '@/lib/i18n';

/**
 * Profile → Goals: every target the app compares against. Rings, bars,
 * calendar markers, "on target" checks and the water buttons all read
 * these values (features/goals). Recommended values stay visible.
 */
export default function GoalsScreen() {
  const goals = useGoals();
  const body = useSettings((s) => s.body);
  const units = useSettings((s) => s.units);
  const set = useSettings((s) => s.set);
  const customWater = useSettings((s) => s.waterPresetsMl);
  const autoTargets = useSettings((s) => s.autoTargets);
  const { c } = useTheme();
  const rec = useRecommendedPlan();
  const weigh = useWeighIns();
  const daily = dailyWeights(weigh.data ?? []);
  const current = daily.length ? daily[daily.length - 1].weight_kg : null;
  const goal: Goal = body.goal ?? 'maintain';
  const pace: Pace = body.pace ?? 'steady';
  const wUnit = units.weight;
  const water = units.water;
  const waterLabel = water === 'ml' ? 'ml' : 'fl oz';
  const waterDefaults = defaultWaterButtons(water);
  const recWorkouts = recommendedWorkoutsPerWeek(body.goal);
  const setBody = (patch: Partial<typeof body>) => set({ body: { ...body, ...patch } });

  return (
    <>
      <Stack.Screen options={{ title: t('Goals') }} />
      <Screen>
        <Text size="sm" color="textSecondary">
          {t('Every ring, bar and calendar marker in Kubat uses these goals.')}
        </Text>

        <MaintenanceCard />
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text weight="medium">{t('Adjust calories automatically')}</Text>
            <Text size="xs" color="textSecondary">
              {t('Once your maintenance is measured (14+ full days), your calorie and macro goals follow it every day. Editing a goal by hand turns this off.')}
            </Text>
          </View>
          <Switch value={autoTargets} onValueChange={(v) => set({ autoTargets: v, autoTargetsDay: null })} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.white} />
        </Card>

        <Label>{t('Calories, macros and water')}</Label>
        <Card>
          <TargetsSection bare />
        </Card>

        <Label>{t('Weight')}</Label>
        <Card style={{ gap: spacing.md }}>
          <Segmented<Goal>
            value={goal}
            onChange={(g) => setBody({ goal: g })}
            options={[
              { value: 'lose', label: t('Lose') },
              { value: 'maintain', label: t('Maintain') },
              { value: 'gain', label: t('Gain') },
            ]}
          />
          {goal !== 'maintain' ? (
            <>
              <NumField
                label={t('Goal weight')}
                value={body.goalWeightKg ? Math.round(weightToDisplay(body.goalWeightKg, wUnit) * 10) / 10 : 0}
                suffix={wUnit}
                note={current ? t('Now {weight}', { weight: `${trimNumber(weightToDisplay(current, wUnit), 1)} ${wUnit}` }) : undefined}
                onCommit={(n) => setBody({ goalWeightKg: n > 0 ? weightFromDisplay(n, wUnit) : null })}
              />
              <Label>{t('Pace')}</Label>
              <Segmented<Pace>
                value={pace}
                onChange={(p) => setBody({ pace: p })}
                options={(['slow', 'steady', 'fast'] as Pace[]).map((p) => ({
                  value: p,
                  label: t('{amount}/wk', { amount: `${trimNumber(weightToDisplay(PACE_KG_PER_WEEK[goal][p], wUnit), 2)} ${wUnit}` }),
                }))}
              />
            </>
          ) : null}
          {rec ? (
            <Text size="sm" color="textSecondary">
              {goal === 'maintain'
                ? t('Recommended {kcal} kcal a day to hold your weight.', { kcal: groupNumber(rec.calories) })
                : `${t('Recommended {kcal} kcal a day · about {amount} a week', { kcal: groupNumber(rec.calories), amount: `${trimNumber(Math.abs(weightToDisplay(rec.kgPerWeek, wUnit)), 2)} ${wUnit}` })}${
                    rec.weeksToGoal ? ` · ${t('goal in ~{n} weeks', { n: rec.weeksToGoal })}` : ''
                  }${rec.capped ? ` ${t('(pace limited for safety)')}` : ''}.`}
              {rec.calories !== goals.calories ? ` ${t('Use “Reset to recommended” above to apply it.')}` : ''}
            </Text>
          ) : (
            <Text size="sm" color="textSecondary">
              {t('Finish setup (Profile → Redo setup) to see recommended calories for this goal.')}
            </Text>
          )}
        </Card>

        <Label>{t('Workouts')}</Label>
        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text>{t('Workouts per week')}</Text>
              <Text size="xs" color={goals.workoutsPerWeek === recWorkouts ? 'success' : 'textSecondary'}>
                {goals.workoutsPerWeek === recWorkouts ? t('Recommended') : `Recommended ${recWorkouts}`}
              </Text>
            </View>
            <IconButton icon="minus" soft label={t('Fewer workouts')} disabled={goals.workoutsPerWeek <= 1} onPress={() => set({ workoutsPerWeek: Math.max(1, goals.workoutsPerWeek - 1) })} />
            <Num value={String(goals.workoutsPerWeek)} size="xl" />
            <IconButton icon="plus" soft label={t('More workouts')} disabled={goals.workoutsPerWeek >= 14} onPress={() => set({ workoutsPerWeek: Math.min(14, goals.workoutsPerWeek + 1) })} />
          </View>
        </Card>

        <Label>{t('On target')}</Label>
        <Card style={{ gap: spacing.sm }}>
          <NumField
            label={t('A day counts as on target within')}
            value={Math.round(goals.onTarget * 100)}
            suffix="%"
            decimals={0}
            recommended={DEFAULT_ON_TARGET_PCT}
            onCommit={(n) => set({ onTargetPct: Math.min(50, Math.max(1, Math.round(n))) })}
          />
          <Text size="xs" color="textSecondary">
            {t('Used by calendar markers, the weekly summary and Progress → Nutrition.')}
          </Text>
        </Card>

        <Label>{t('Water buttons')}</Label>
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
            <NumField
              label={t('Small glass')}
              value={Math.round(waterToDisplay(goals.waterSmallMl, water))}
              suffix={waterLabel}
              decimals={0}
              recommended={Math.round(waterToDisplay(waterDefaults.small, water))}
              onCommit={(n) => n > 0 && set({ waterPresetsMl: { small: Math.round(waterFromDisplay(n, water)), large: goals.waterLargeMl } })}
            />
            <NumField
              label={t('Large glass')}
              value={Math.round(waterToDisplay(goals.waterLargeMl, water))}
              suffix={waterLabel}
              decimals={0}
              recommended={Math.round(waterToDisplay(waterDefaults.large, water))}
              onCommit={(n) => n > 0 && set({ waterPresetsMl: { small: goals.waterSmallMl, large: Math.round(waterFromDisplay(n, water)) } })}
            />
          </View>
          {customWater ? <Button title={t('Reset to recommended')} icon="reset" variant="secondary" small onPress={() => set({ waterPresetsMl: null })} /> : null}
        </Card>
      </Screen>
    </>
  );
}
