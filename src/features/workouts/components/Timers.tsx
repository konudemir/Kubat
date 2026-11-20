import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, Vibration, View } from 'react-native';

import { ProgressBar, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { radius, spacing, useTheme } from '@/theme';
import { cancelRestDone, scheduleRestDone } from '../logic/restNotifications';
import { useActiveWorkout } from '../state/active';

/** Re-render every `ms` milliseconds. */
export function useTick(ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

export function ElapsedTimer({ since, size = 'md' as const }: { since: number; size?: 'md' | 'lg' | 'xl' }) {
  useTick();
  return (
    <Text size={size} weight="bold" tabular color="accent">
      {formatDuration((Date.now() - since) / 1000)}
    </Text>
  );
}

/** Rest countdown bar with -15 / +15 / skip. Vibrates when finished. */
export function RestTimerBar() {
  const { c } = useTheme();
  const rest = useActiveWorkout((s) => s.rest);
  const adjust = useActiveWorkout((s) => s.adjustRest);
  const clear = useActiveWorkout((s) => s.clearRest);
  useTick(500);
  const remaining = rest ? Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000)) : 0;

  useEffect(() => {
    if (rest && remaining === 0) {
      Vibration.vibrate([0, 400, 200, 400]);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      clear();
    }
  }, [rest, remaining, clear]);

  if (!rest) return null;
  const change = (d: number) => {
    adjust(d);
    const left = Math.max(0, (rest.endsAt + d * 1000 - Date.now()) / 1000);
    void scheduleRestDone(left, rest.exerciseName);
  };
  return (
    <View style={{ backgroundColor: c.surfaceRaised, borderTopWidth: 1, borderTopColor: c.border, padding: spacing.md, gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text size="sm" color="textSecondary" style={{ flex: 1 }} numberOfLines={1}>
          Rest · {rest.exerciseName}
        </Text>
        <RestBtn label="−15" onPress={() => change(-15)} />
        <Text size="xl" weight="heavy" tabular style={{ minWidth: 64, textAlign: 'center' }}>
          {formatDuration(remaining)}
        </Text>
        <RestBtn label="+15" onPress={() => change(15)} />
        <RestBtn
          label="Skip"
          accent
          onPress={() => {
            clear();
            void cancelRestDone();
          }}
        />
      </View>
      <ProgressBar value={remaining} max={rest.duration || 1} />
    </View>
  );
}

function RestBtn({ label, onPress, accent }: { label: string; onPress: () => void; accent?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: 48,
        height: 40,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.sm,
        backgroundColor: accent ? c.accent : pressed ? c.border : c.surface,
      })}>
      <Text weight="semibold" color={accent ? 'onAccent' : 'text'} size="sm">
        {label}
      </Text>
    </Pressable>
  );
}
