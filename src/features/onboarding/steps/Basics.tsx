import { TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BullMark, Text, useFontStyle } from '@/components';
import { font, radius, spacing, useTheme } from '@/theme';
import { ChoiceCard, enterUp, Wordmark } from '../components/Bits';
import type { Activity, Goal } from '../logic/plan';
import { t } from '@/lib/i18n';

export function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <Animated.View entering={enterUp()} style={{ gap: spacing.xs }}>
      <Text weight="bold" style={{ fontSize: font.xl + 2, lineHeight: font.xl + 10 }}>
        {title}
      </Text>
      {sub ? <Text color="textSecondary">{sub}</Text> : null}
    </Animated.View>
  );
}

export function WelcomeStep() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl }}>
      <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: spacing.md }}>
        <BullMark size={88} />
        <Wordmark />
      </Animated.View>
      <Animated.View entering={FadeIn.delay(900).duration(500)} style={{ alignItems: 'center', gap: spacing.sm }}>
        <Text size="lg" weight="bold" align="center">
          {t('Train. Eat. Progress.')}
        </Text>
        <Text color="textSecondary" align="center">
          {t('Let’s set you up — takes a minute.')}
        </Text>
      </Animated.View>
    </View>
  );
}

export function NameStep({ name, onChange, onSubmit }: { name: string; onChange: (s: string) => void; onSubmit: () => void }) {
  const { c } = useTheme();
  const ff = useFontStyle('bold');
  return (
    <View style={{ gap: spacing.xxl }}>
      <StepTitle title={t('What should we call you?')} />
      <TextInput
        autoFocus
        value={name}
        onChangeText={onChange}
        placeholder={t('Your name')}
        placeholderTextColor={c.textMuted}
        selectionColor={c.accent}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={onSubmit}
        maxLength={40}
        style={[{ fontSize: font.xl, color: c.text, borderBottomWidth: 2, borderBottomColor: name ? c.accent : c.border, paddingVertical: spacing.md, borderRadius: radius.sm }, ff]}
      />
    </View>
  );
}

const GOALS: { value: Goal; title: string; sub: string; icon: 'flame' | 'swap' | 'dumbbell' }[] = [
  { value: 'lose', get title() { return t('Lose fat'); }, get sub() { return t('Lean out, keep the muscle'); }, icon: 'flame' },
  { value: 'maintain', get title() { return t('Maintain'); }, get sub() { return t('Stay where you are, get fitter'); }, icon: 'swap' },
  { value: 'gain', get title() { return t('Build muscle'); }, get sub() { return t('Grow stronger with a small surplus'); }, icon: 'dumbbell' },
];

export function GoalStep({ name, value, onPick }: { name: string; value: Goal | null; onPick: (g: Goal) => void }) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={name ? t('What’s your goal, {name}?', { name }) : t('What’s your goal?')} />
      <View style={{ gap: spacing.md }}>
        {GOALS.map((g, i) => (
          <ChoiceCard key={g.value} index={i} icon={g.icon} title={g.title} subtitle={g.sub} selected={value === g.value} onPress={() => onPick(g.value)} tint={g.value === 'lose' ? 'warning' : g.value === 'gain' ? 'accent' : 'success'} />
        ))}
      </View>
    </View>
  );
}

const ACTIVITIES: { value: Activity; title: string; sub: string; icon: 'monitor' | 'footprints' | 'bike' | 'zap' }[] = [
  { value: 'sedentary', get title() { return t('Mostly sitting'); }, get sub() { return t('Desk job, a few short walks'); }, icon: 'monitor' },
  { value: 'light', get title() { return t('Lightly active'); }, get sub() { return t('On your feet some, walks most days'); }, icon: 'footprints' },
  { value: 'moderate', get title() { return t('Active'); }, get sub() { return t('Training 3–5× a week or an active job'); }, icon: 'bike' },
  { value: 'active', get title() { return t('Very active'); }, get sub() { return t('Hard training most days or a physical job'); }, icon: 'zap' },
];

export function ActivityStep({ name, value, onPick }: { name: string; value: Activity | null; onPick: (a: Activity) => void }) {
  return (
    <View style={{ gap: spacing.xl }}>
      <StepTitle title={name ? t('How active is a normal day, {name}?', { name }) : t('How active is a normal day?')} />
      <View style={{ gap: spacing.md }}>
        {ACTIVITIES.map((a, i) => (
          <ChoiceCard key={a.value} index={i} icon={a.icon} title={a.title} subtitle={a.sub} selected={value === a.value} onPress={() => onPick(a.value)} />
        ))}
      </View>
    </View>
  );
}
