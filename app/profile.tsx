import { useMemo, useState } from 'react';
import { Stack } from 'expo-router';
import { View } from 'react-native';

import { BullMark, Button, Input, Screen, Sheet, Text } from '@/components';
import { BodyCard } from '@/features/body/components/BodyCard';
import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights, weightChange } from '@/features/diet/logic/weight';
import { signOutEverywhere } from '@/features/profile/account';
import { GoalsCard } from '@/features/profile/components/GoalsCard';
import { ProfileHero } from '@/features/profile/components/ProfileHero';
import { AboutSection, AccountSection, AppSection, DangerSection, DataSection, PreferencesSection } from '@/features/profile/components/SettingsGroups';
import { StatsRow, type ProfileStat } from '@/features/profile/components/StatsRow';
import { computeStreak, displayName, initials } from '@/features/today/logic/today';
import { usePremium } from '@/features/premium/api';
import { useLoggedDays } from '@/features/today/useLoggedDays';
import { useWorkouts } from '@/features/workouts/api/queries';
import { confirm } from '@/lib/confirm';
import { monthNameLong, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useQueue } from '@/lib/queue/store';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { BUILD_LABEL } from '@/lib/version';
import { t, tp } from '@/lib/i18n';

const ALL = '2000-01-01';

export default function Profile() {
  const user = useSession((s) => s.session?.user);
  const email = user?.email ?? '';
  const name = useSettings((s) => s.name);
  const unit = useSettings((s) => s.units.weight);
  const pending = useQueue((s) => s.ops.length);
  const premium = usePremium();
  const [editName, setEditName] = useState<string | null>(null);

  const workouts = useWorkouts();
  const weigh = useWeighIns();
  const { days } = useLoggedDays(ALL);
  const daily = useMemo(() => dailyWeights(weigh.data ?? []), [weigh.data]);
  const latest = daily[daily.length - 1];
  const change30 = weightChange(daily, 30);
  const created = user?.created_at ? new Date(user.created_at) : null;
  const memberSince = created ? `${monthNameLong(created.getMonth())} ${created.getFullYear()}` : '';
  const shownName = name.trim() || displayName(null, email);

  const stats: ProfileStat[] = [
    { label: t('Workouts'), value: groupNumber(workouts.data?.length ?? 0) },
    { label: t('Day streak'), value: String(computeStreak(days, today())) },
    { label: t('Days logged'), value: groupNumber(days.size) },
    {
      label: t('Weight'),
      value: latest ? trimNumber(weightToDisplay(latest.weight_kg, unit), 1) : '—',
      unit: latest ? unit : undefined,
      sub: change30 === null ? (latest ? t('No change data yet') : t('No weigh-ins')) : t('{change} in 30 days', { change: `${change30 > 0 ? '+' : ''}${trimNumber(weightToDisplay(change30, unit), 1)} ${unit}` }),
    },
  ];

  const signOut = async () => {
    const warn = pending ? tp(pending, '{n} change hasn’t synced yet and will be lost.', '{n} changes haven’t synced yet and will be lost.') : '';
    if (!(await confirm(t('Sign out?'), warn, t('Sign out')))) return;
    await signOutEverywhere();
  };

  const saveName = () => {
    useSettings.getState().set({ name: (editName ?? '').trim() });
    haptic.success();
    setEditName(null);
  };

  return (
    <>
      <Stack.Screen options={{ title: t('Profile') }} />
      <Screen>
        <ProfileHero name={shownName} email={email} memberSince={memberSince} initials={initials(name, email)} onEditName={() => setEditName(name)} premium={premium} />
        <StatsRow stats={stats} />
        <GoalsCard />
        <BodyCard />
        <PreferencesSection latestWeightKg={latest?.weight_kg ?? null} />
        <AccountSection name={name} email={email} onEditName={() => setEditName(name)} />
        <AppSection />
        <DataSection />
        <AboutSection />
        <DangerSection onSignOut={() => void signOut()} />
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <BullMark size={36} />
          <Text size="xs" color="textMuted" align="center">
            Kubat · {BUILD_LABEL}
          </Text>
        </View>
      </Screen>
      <Sheet visible={editName !== null} onClose={() => setEditName(null)} title={t('Your name')}>
        <Input value={editName ?? ''} onChangeText={setEditName} placeholder={t('What should we call you?')} autoFocus autoCapitalize="words" returnKeyType="done" onSubmitEditing={saveName} maxLength={40} />
        <Button title={t('Save')} onPress={saveName} />
      </Sheet>
    </>
  );
}
