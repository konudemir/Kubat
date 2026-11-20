import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { AnimatedNumber, Label, ProgressBar, Ring, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { formatWater, type WaterUnit } from '@/lib/units';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { Confetti } from '../components/Confetti';
import type { Plan } from '../logic/plan';

function Building() {
  const { c } = useTheme();
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }), -1, false);
  }, [spin]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }, { scale: 0.9 + 0.1 * Math.sin(spin.value * Math.PI) }] }));
  return (
    <Animated.View entering={FadeIn} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
      <Animated.View style={[{ width: 96, height: 96, borderRadius: radius.pill, borderWidth: 8, borderColor: c.surfaceRaised, borderTopColor: c.accent, borderRightColor: c.accent }, ring]} />
      <Text size="xl" weight="bold">
        Building your plan…
      </Text>
    </Animated.View>
  );
}

function MacroRow({ label, grams, color, index }: { label: string; grams: number; color: keyof ColorTokens; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(500 + index * 150).springify().damping(16)} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text weight="semibold">{label}</Text>
        <AnimatedNumber value={grams} weight="bold" format={(n) => `${Math.round(n)} g`} duration={1000} />
      </View>
      <ProgressBar value={1} max={1} color={color} height={8} />
    </Animated.View>
  );
}

/** "Building your plan…" (~1.5 s) then the reveal with confetti. */
export function PlanStep({ name, plan, explanation, waterUnit }: { name: string; plan: Plan; explanation: string; waterUnit: WaterUnit }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setRevealed(true);
      haptic.success();
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  if (!revealed) return <Building />;
  return (
    <View style={{ gap: spacing.lg }}>
      <Animated.View entering={FadeInDown.springify().damping(16)} style={{ gap: spacing.xs }}>
        <Text weight="heavy" style={{ fontSize: 30 }}>
          {name ? `Your plan, ${name}` : 'Your plan'}
        </Text>
        <Text color="textSecondary">{explanation}</Text>
      </Animated.View>
      <View style={{ alignItems: 'center', paddingVertical: spacing.sm }}>
        <Ring value={plan.calories} max={plan.calories} size={190} stroke={16} color="calories">
          <AnimatedNumber value={plan.calories} duration={1300} weight="heavy" style={{ fontSize: 44 }} format={(n) => Math.round(n).toLocaleString('en-US')} />
          <Text size="sm" color="textSecondary">
            kcal / day
          </Text>
        </Ring>
      </View>
      <View style={{ gap: spacing.md }}>
        <MacroRow index={0} label="Protein" grams={plan.protein_g} color="protein" />
        <MacroRow index={1} label="Carbs" grams={plan.carbs_g} color="carbs" />
        <MacroRow index={2} label="Fat" grams={plan.fat_g} color="fat" />
      </View>
      <Animated.View entering={FadeInDown.delay(1000).springify()} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>Water goal</Label>
        <Text weight="bold" color="water">
          {formatWater(plan.waterMl, waterUnit)}
        </Text>
      </Animated.View>
      <Confetti originY={120} />
    </View>
  );
}
