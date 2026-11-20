import { TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Text, useFontStyle } from '@/components';
import { font, radius, spacing, useTheme } from '@/theme';
import { ChoiceCard, Wordmark } from '../components/Bits';
import type { Activity, Goal } from '../logic/plan';

export function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)} style={{ gap: spacing.xs }}>
      <Text weight="heavy" style={{ fontSize: font.xxl + 2, lineHeight: font.xxl + 10 }}>
        {title}
      </Text>
      {sub ? <Text color="textSecondary">{sub}</Text> : null}
    </Animated.View>
  );
}

export function WelcomeStep() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
      <Wordmark />
      <Animated.View entering={FadeIn.delay(900).duration(500)} style={{ alignItems: 'center', gap: spacing.sm }}>
        <Text size="xl" weight="bold" align="center">
          Train. Eat. Progress.
        </Text>
        <Text color="textSecondary" align="center">
          Let’s set you up — takes a minute.
        </Text>
      </Animated.View>
    </View>
  );
}

export function NameStep({ name, onChange, onSubmit }: { name: string; onChange: (s: string) => void; onSubmit: () => void }) {
  const { c } = useTheme();
  const ff = useFontStyle('heavy');
  return (
    <View style={{ gap: spacing.xxl }}>
      <StepTitle title="What should we call you?" />
      <TextInput
        autoFocus
        value={name}
        onChangeText={onChange}
        placeholder="Your name"
        placeholderTextColor={c.textMuted}
        selectionColor={c.accent}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={onSubmit}
        maxLength={40}
        style={[{ fontSize: 34, color: c.text, borderBottomWidth: 2, borderBottomColor: name ? c.accent : c.border, paddingVertical: spacing.md, borderRadius: radius.sm }, ff]}
      />
    </View>
  );
}

const GOALS: { value: Goal; title: string; sub: string; icon: 'flame-outline' | 'swap-horizontal-outline' | 'barbell-outline' }[] = [
  { value: 'lose', title: 'Lose fat', sub: 'Lean out, keep the muscle', icon: 'flame-outline' },
  { value: 'maintain', title: 'Maintain', sub: 'Stay where you are, get fitter', icon: 'swap-horizontal-outline' },
  { value: 'gain', title: 'Build muscle', sub: 'Grow stronger with a small surplus', icon: 'barbell-outline' },
];

export function GoalStep({ name, value, onPick }: { name: string; value: Goal | null; onPick: (g: Goal) => void }) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={name ? `Nice to meet you, ${name}! What’s the goal?` : 'What’s the goal?'} />
      <View style={{ gap: spacing.md }}>
        {GOALS.map((g, i) => (
          <ChoiceCard key={g.value} index={i} icon={g.icon} title={g.title} subtitle={g.sub} selected={value === g.value} onPress={() => onPick(g.value)} tint={g.value === 'lose' ? 'warning' : g.value === 'gain' ? 'accent' : 'success'} />
        ))}
      </View>
    </View>
  );
}

const ACTIVITIES: { value: Activity; title: string; sub: string; icon: 'desktop-outline' | 'walk-outline' | 'bicycle-outline' | 'flash-outline' }[] = [
  { value: 'sedentary', title: 'Mostly sitting', sub: 'Desk job, a few short walks', icon: 'desktop-outline' },
  { value: 'light', title: 'Lightly active', sub: 'On your feet some, walks most days', icon: 'walk-outline' },
  { value: 'moderate', title: 'Active', sub: 'Training 3–5× a week or an active job', icon: 'bicycle-outline' },
  { value: 'active', title: 'Very active', sub: 'Hard training most days or a physical job', icon: 'flash-outline' },
];

export function ActivityStep({ name, value, onPick }: { name: string; value: Activity | null; onPick: (a: Activity) => void }) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={name ? `How active is a normal day, ${name}?` : 'How active is a normal day?'} />
      <View style={{ gap: spacing.md }}>
        {ACTIVITIES.map((a, i) => (
          <ChoiceCard key={a.value} index={i} icon={a.icon} title={a.title} subtitle={a.sub} selected={value === a.value} onPress={() => onPick(a.value)} />
        ))}
      </View>
    </View>
  );
}
