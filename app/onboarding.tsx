import { Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Button, IconButton, Sheet, Text } from '@/components';
import { logWeight } from '@/features/diet/api/mutations';
import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights } from '@/features/diet/logic/weight';
import { ageFromBirthYear, computePlan, explainPlan, type Goal } from '@/features/onboarding/logic/plan';
import { defaultGoalWeight, seedOnboarding } from '@/features/onboarding/seed';
import { stepsFor, useOnboarding, type StepId } from '@/features/onboarding/state';
import { ActivityStep, GoalStep, NameStep, WelcomeStep } from '@/features/onboarding/steps/Basics';
import { BodyStep, fmtKg, TargetStep } from '@/features/onboarding/steps/BodySteps';
import { PlanStep } from '@/features/onboarding/steps/PlanStep';
import { EASE } from '@/features/onboarding/components/Bits';
import { HealthDisclaimer } from '@/features/legal/components/HealthDisclaimer';
import { legalLang, lt } from '@/features/legal/lang';
import { TargetsSection } from '@/features/profile/components/SettingsSections';
import { useWhatsNew } from '@/features/whatsnew/store';
import { today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { EMPTY_MACRO_PLAN, useSettings } from '@/lib/settings';
import { BUILD_LABEL } from '@/lib/version';
import { centeredColumn, layout, radius, spacing, useTheme, useWide } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

/** One question per screen setup flow (~60 s). Answers persist per step. */
export default function Onboarding() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const d = useOnboarding();
  const units = useSettings((s) => s.units);
  const weigh = useWeighIns();
  const [dir, setDir] = useState(1);
  const [adjust, setAdjust] = useState(false);

  const latest = useMemo(() => {
    const w = dailyWeights(weigh.data ?? []);
    return w.length ? w[w.length - 1].weight_kg : null;
  }, [weigh.data]);
  useEffect(() => {
    seedOnboarding(latest);
  }, [latest]);

  const steps = stepsFor(d.goal);
  const idx = Math.max(0, steps.indexOf(d.step));
  const step: StepId = steps[idx];
  const goalWeight = d.goal && d.goal !== 'maintain' ? (d.goalWeightKg ?? defaultGoalWeight(d.goal, d.weightKg)) : null;
  const plan = useMemo(
    () =>
      computePlan({
        sex: d.sex ?? 'male',
        age: ageFromBirthYear(d.birthYear),
        heightCm: d.heightCm,
        weightKg: d.weightKg,
        activity: d.activity ?? 'light',
        goal: d.goal ?? 'maintain',
        pace: d.pace,
        goalWeightKg: goalWeight,
      }),
    [d.sex, d.birthYear, d.heightCm, d.weightKg, d.activity, d.goal, d.pace, goalWeight],
  );

  const go = (to: number) => {
    const next = steps[Math.min(steps.length - 1, Math.max(0, to))];
    setDir(to >= idx ? 1 : -1);
    d.set({ step: next });
  };
  const next = () => go(idx + 1);
  const back = () => {
    if (idx === 0) return false;
    go(idx - 1);
    return true;
  };

  // Entering the plan step applies the plan, so "Adjust" edits the real targets.
  useEffect(() => {
    if (step !== 'plan') return;
    useSettings.getState().set({ targets: { calories: plan.calories, protein_g: plan.protein_g, carbs_g: plan.carbs_g, fat_g: plan.fat_g }, macroPlan: EMPTY_MACRO_PLAN, waterGoalMl: plan.waterMl });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => sub.remove();
  });

  const finishing = useRef(false);
  const finish = () => {
    if (finishing.current) return;
    finishing.current = true;
    const s = useSettings.getState();
    s.set({
      name: d.name.trim(),
      onboardingDone: true,
      body: { sex: d.sex, birthYear: d.birthYear, heightCm: d.heightCm, goal: d.goal, goalWeightKg: goalWeight, pace: d.goal === 'maintain' ? null : d.pace, activity: d.activity },
    });
    if (s.isNewAccount) useWhatsNew.getState().markSeen(BUILD_LABEL);
    if (latest === null || Math.abs(latest - d.weightKg) >= 0.05) logWeight(today(), d.weightKg, weigh.data ?? []);
    d.set({ step: 'welcome' });
    haptic.success();
    router.replace('/today');
  };

  const pickGoal = (g: Goal) => {
    d.set({ goal: g, goalWeightKg: g === 'maintain' ? null : d.goal === g ? d.goalWeightKg : defaultGoalWeight(g, d.weightKg) });
    setTimeout(() => {
      const st = stepsFor(g);
      setDir(1);
      useOnboarding.getState().set({ step: st[st.indexOf('goal') + 1] });
    }, 450);
  };

  // progress bar
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(idx / (steps.length - 1), { duration: 420, easing: EASE });
  }, [idx, steps.length, progress]);
  const bar = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  // swipe from the left edge to go back (rulers own the rest of the screen)
  const swipe = Gesture.Pan()
    .hitSlop({ left: 0, width: 28 })
    .activeOffsetX(16)
    .onEnd((e) => {
      if (e.translationX > 70) scheduleOnRN(back);
    });

  const canContinue = step === 'welcome' || step === 'name' || (step === 'goal' && !!d.goal) || (step === 'body' && !!d.sex) || step === 'target' || (step === 'activity' && !!d.activity) || step === 'disclaimer';
  const fmtW = (kg: number) => `${fmtKg(kg, units.weight)} ${units.weight}`;

  let content: React.ReactNode = null;
  if (step === 'welcome') content = <WelcomeStep />;
  else if (step === 'name') content = <NameStep name={d.name} onChange={(name) => d.set({ name })} onSubmit={next} />;
  else if (step === 'goal') content = <GoalStep name={d.name.trim().split(' ')[0]} value={d.goal} onPick={pickGoal} />;
  else if (step === 'body')
    content = (
      <BodyStep
        name={d.name.trim().split(' ')[0]}
        sex={d.sex}
        birthYear={d.birthYear}
        heightCm={d.heightCm}
        weightKg={d.weightKg}
        unit={units.weight}
        onUnit={(weight) => useSettings.getState().set({ units: { ...units, weight } })}
        onChange={(p) => d.set(p)}
      />
    );
  else if (step === 'target' && d.goal && d.goal !== 'maintain' && goalWeight !== null)
    content = <TargetStep goal={d.goal} weightKg={d.weightKg} goalWeightKg={goalWeight} pace={d.pace} unit={units.weight} weeks={plan.weeksToGoal} onChange={(p) => d.set(p)} />;
  else if (step === 'activity')
    content = (
      <ActivityStep
        name={d.name.trim().split(' ')[0]}
        value={d.activity}
        onPick={(activity) => {
          d.set({ activity });
          setTimeout(() => {
            setDir(1);
            useOnboarding.getState().set({ step: 'disclaimer' });
          }, 450);
        }}
      />
    );
  else if (step === 'disclaimer')
    content = (
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <Text size="xl" weight="bold">
          {lt(legalLang(), 'disclaimerTitle')}
        </Text>
        <HealthDisclaimer bare />
      </View>
    );
  else if (step === 'plan') content = <PlanStep name={d.name.trim().split(' ')[0]} plan={plan} explanation={explainPlan(plan, d.goal ?? 'maintain', fmtW)} waterUnit={units.water} />;

  const skippable = step === 'name' || step === 'target';
  // Desktop web: one narrow centered column (top bar, step, buttons).
  const column = centeredColumn(wide, layout.formMaxWidth);
  return (
    <GestureDetector gesture={swipe}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
        <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
        <View style={[{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, height: insets.top + 56 }, column]}>
          <View style={{ width: 44 }}>{idx > 0 ? <IconButton icon="chevron-left" onPress={back} label={t('Back')} /> : null}</View>
          <View style={{ flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
            <Animated.View style={[{ height: 6, borderRadius: radius.pill, backgroundColor: c.accent }, bar]} />
          </View>
          <View style={{ width: 44, alignItems: 'flex-end' }}>
            {skippable ? (
              <Pressable onPress={next} hitSlop={10}>
                <Text size="sm" weight="semibold" color="textSecondary">
                  {t('Skip')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <Animated.View
          key={step}
          entering={(dir > 0 ? FadeInRight : FadeInLeft).duration(340).delay(60).easing(EASE)}
          exiting={(dir > 0 ? FadeOutLeft : FadeOutRight).duration(180)}
          style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ flexGrow: 1, padding: spacing.xl, paddingTop: spacing.lg }, column]} showsVerticalScrollIndicator={false}>
            {content}
          </ScrollView>
        </Animated.View>
        <View style={[{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: insets.bottom + spacing.lg, gap: spacing.sm }, column]}>
          {step === 'plan' ? (
            <>
              <Button title={t('Let’s go')} large onPress={finish} />
              <Button title={t('Adjust')} variant="ghost" small onPress={() => setAdjust(true)} />
            </>
          ) : step === 'goal' || step === 'activity' ? (
            canContinue ? <Button title={t('Continue')} large onPress={next} /> : <View style={{ height: 56 }} />
          ) : (
            <Button title={step === 'welcome' ? t('Start') : step === 'disclaimer' ? lt(legalLang(), 'disclaimerOk') : t('Continue')} large disabled={!canContinue} onPress={next} />
          )}
        </View>
        <Sheet visible={adjust} onClose={() => setAdjust(false)} title={t('Adjust your targets')} subtitle={t('Change anything — your recommended values stay shown')}>
          <TargetsSection bare recommended={plan} />
          <Button title={t('Done')} onPress={() => setAdjust(false)} />
        </Sheet>
      </KeyboardAvoidingView>
    </GestureDetector>
  );
}
