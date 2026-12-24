import { useEffect, useState } from 'react';
import { Vibration, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { control, layout, motion, radius, spacing, touch, useTheme, useWide, type font } from '@/theme';
import { cancelRestDone, scheduleRestDone } from '../logic/restNotifications';
import { useActiveWorkout, type RestTimer } from '../state/active';
import { t } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';

/** Re-render every `ms` milliseconds. */
export function useTick(ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

export function ElapsedTimer({ since, size = 'md', color = 'text' }: { since: number; size?: keyof typeof font; color?: 'text' | 'accent' | 'textSecondary' }) {
  useTick();
  return (
    <Text size={size} weight="semibold" color={color}>
      {formatDuration((Date.now() - since) / 1000)}
    </Text>
  );
}

/** Height reserved under the workout content while the rest dock is visible. */
export const REST_DOCK_SPACE = control.lg + spacing.lg * 2;

/**
 * Rest countdown docked at the bottom: a compact bar that fills as time runs
 * out, with −15 / +15 / Skip. It never covers the set you're editing — the
 * workout list reserves space for it. Vibrates + success haptic when done.
 */
export function RestDock() {
  const rest = useActiveWorkout((s) => s.rest);
  // Mounted (and ticking) only while a rest is running.
  return rest ? <RestCountdown rest={rest} /> : null;
}

function RestCountdown({ rest }: { rest: RestTimer }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const adjust = useActiveWorkout((s) => s.adjustRest);
  const clear = useActiveWorkout((s) => s.clearRest);
  const wide = useWide();
  useTick(250);
  // eslint-disable-next-line react-hooks/purity -- countdown reads the clock on every tick
  const remaining = Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000));

  useEffect(() => {
    if (remaining === 0) {
      Vibration.vibrate([0, 400, 200, 400]);
      haptic.success();
      clear();
    }
  }, [remaining, clear]);

  const pct = rest.duration > 0 ? Math.min(1, remaining / rest.duration) : 0;
  const change = (d: number) => {
    haptic.tap();
    adjust(d);
    const left = Math.max(0, (rest.endsAt + d * 1000 - Date.now()) / 1000);
    void scheduleRestDone(left, rest.exerciseName);
  };
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.base)}
      exiting={FadeOutDown.duration(motion.fast)}
      style={[
        { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + spacing.lg },
        // Desktop web: same width as the centered workout column.
        wide ? { left: '50%', right: undefined, width: layout.contentMaxWidth - spacing.lg * 2, marginLeft: -(layout.contentMaxWidth / 2 - spacing.lg) } : null,
      ]}>
      <View style={{ height: control.lg, borderRadius: radius.md, backgroundColor: c.surfaceRaised, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, gap: spacing.xs }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct * 100}%`, backgroundColor: c.accentSoft }} />
        <View style={{ flex: 1 }}>
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            {`${t('Rest')} · ${rest.exerciseName}`}
          </Text>
          <Text size="lg" weight="semibold">
            {formatDuration(remaining)}
          </Text>
        </View>
        <DockBtn label="−15" a11y={t('15 seconds less')} onPress={() => change(-15)} />
        <DockBtn label="+15" a11y={t('15 seconds more')} onPress={() => change(15)} />
        <DockBtn
          label={t('Skip')}
          a11y={t('Skip rest')}
          strong
          onPress={() => {
            haptic.tap();
            clear();
            void cancelRestDone();
          }}
        />
      </View>
    </Animated.View>
  );
}

function DockBtn({ label, a11y, onPress, strong }: { label: string; a11y: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => ({ minWidth: touch.large, height: control.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
      <Text weight="semibold" color={strong ? 'accent' : 'text'}>
        {label}
      </Text>
    </Pressable>
  );
}
