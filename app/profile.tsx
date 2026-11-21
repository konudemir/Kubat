import { useMemo, useState } from 'react';
import { Stack } from 'expo-router';

import { Button, Input, Screen, Sheet, Text } from '@/components';
import { BodyCard } from '@/features/body/components/BodyCard';
import { useWeighIns } from '@/features/diet/api/queries';
import { dailyWeights, weightChange } from '@/features/diet/logic/weight';
import { deleteAllMyData, signOutEverywhere } from '@/features/profile/account';
import { GoalsCard } from '@/features/profile/components/GoalsCard';
import { ProfileHero } from '@/features/profile/components/ProfileHero';
import { AccountSection, AppSection, DangerSection, DataSection, PreferencesSection } from '@/features/profile/components/SettingsGroups';
import { StatsRow, type ProfileStat } from '@/features/profile/components/StatsRow';
import { computeStreak, displayName, initials } from '@/features/today/logic/today';
import { usePremium } from '@/features/premium/api';
import { useLoggedDays } from '@/features/today/useLoggedDays';
import { useWorkouts } from '@/features/workouts/api/queries';
import { confirm } from '@/lib/confirm';
import { monthName, today } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useQueue } from '@/lib/queue/store';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { BUILD_LABEL } from '@/lib/version';

const ALL = '2000-01-01';

export default function Profile() {
  const user = useSession((s) => s.session?.user);
  const email = user?.email ?? '';
  const name = useSettings((s) => s.name);
  const unit = useSettings((s) => s.units.weight);
  const pending = useQueue((s) => s.ops.length);
  const [busy, setBusy] = useState(false);
  const premium = usePremium();
  const [editName, setEditName] = useState<string | null>(null);

  const workouts = useWorkouts();
  const weigh = useWeighIns();
  const { days } = useLoggedDays(ALL);
  const daily = useMemo(() => dailyWeights(weigh.data ?? []), [weigh.data]);
  const latest = daily[daily.length - 1];
  const change30 = weightChange(daily, 30);
  const created = user?.created_at ? new Date(user.created_at) : null;
  const memberSince = created ? `${monthName(created.getMonth())} ${created.getFullYear()}` : '';
  const shownName = name.trim() || displayName(null, email);

  const stats: ProfileStat[] = [
    { label: 'Workouts', value: groupNumber(workouts.data?.length ?? 0) },
    { label: 'Day streak', value: String(computeStreak(days, today())) },
    { label: 'Days logged', value: groupNumber(days.size) },
    {
      label: 'Weight',
      value: latest ? trimNumber(weightToDisplay(latest.weight_kg, unit), 1) : '—',
      unit: latest ? unit : undefined,
      sub: change30 === null ? (latest ? 'No change data yet' : 'No weigh-ins') : `${change30 > 0 ? '+' : ''}${trimNumber(weightToDisplay(change30, unit), 1)} ${unit} in 30 days`,
    },
  ];

  const signOut = async () => {
    const warn = pending ? `${pending} change(s) haven't synced yet and will be lost.` : '';
    if (!(await confirm('Sign out?', warn, 'Sign out'))) return;
    await signOutEverywhere();
  };

  const deleteData = async () => {
    if (!(await confirm('Delete ALL your data?', 'Workouts, meals, weigh-ins, measurements and all other logs will be permanently deleted from the server. This cannot be undone.', 'Delete'))) return;
    if (!(await confirm('Are you absolutely sure?', 'Last chance.', 'Delete everything'))) return;
    setBusy(true);
    try {
      await deleteAllMyData();
      toast.success('All your data was deleted');
    } catch (e) {
      toast.error(`Delete failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const saveName = () => {
    useSettings.getState().set({ name: (editName ?? '').trim() });
    haptic.success();
    setEditName(null);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Profile' }} />
      <Screen>
        <ProfileHero name={shownName} email={email} memberSince={memberSince} initials={initials(name, email)} onEditName={() => setEditName(name)} premium={premium} />
        <StatsRow stats={stats} />
        <GoalsCard />
        <BodyCard />
        <PreferencesSection latestWeightKg={latest?.weight_kg ?? null} />
        <AccountSection name={name} email={email} onEditName={() => setEditName(name)} />
        <AppSection />
        <DataSection />
        <DangerSection onSignOut={() => void signOut()} onDelete={() => void deleteData()} busy={busy} />
        <Text size="xs" color="textMuted" align="center">
          Kubat · {BUILD_LABEL}
        </Text>
      </Screen>
      <Sheet visible={editName !== null} onClose={() => setEditName(null)} title="Your name">
        <Input value={editName ?? ''} onChangeText={setEditName} placeholder="What should we call you?" autoFocus autoCapitalize="words" returnKeyType="done" onSubmitEditing={saveName} maxLength={40} />
        <Button title="Save" onPress={saveName} />
      </Sheet>
    </>
  );
}
