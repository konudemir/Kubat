import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { flushQueue } from '@/lib/queue/sync';
import { useQueue } from '@/lib/queue/store';
import { haptic } from '@/lib/haptics';
import { icon, layout, motion, radius, spacing, tabBar, useTheme, useWide } from '@/theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { t, tk, tp } from '@/lib/i18n';

/** Human names for the tables a rejected change belonged to. */
const WHAT: Record<string, string> = {
  meal_entries: tk('meal'),
  meal_entry_items: tk('meal'),
  water_logs: tk('water'),
  weigh_ins: tk('weigh-in'),
  workouts: tk('workout'),
  workout_exercises: tk('workout'),
  sets: tk('workout'),
  workout_templates: tk('workout template'),
  template_exercises: tk('workout template'),
  foods: tk('food'),
  saved_meals: tk('saved meal'),
  saved_meal_items: tk('saved meal'),
  body_measurements: tk('measurement'),
  creatine_logs: tk('creatine log'),
  diet_day_flags: tk('day answer'),
  profiles: tk('settings'),
  exercises: tk('exercise'),
};

/**
 * Stays on screen when the server rejected changes (after 4 tries), so a lost
 * entry can't go unnoticed: Retry puts them back in the queue, Details opens
 * Profile → App → Sync, × hides it until something else fails.
 */
export function SyncIssueBanner() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const failed = useQueue((s) => s.failed);
  const seen = useQueue((s) => s.failedSeen);
  const fresh = failed.length - seen;
  if (fresh <= 0) return null;
  const kinds = [...new Set(failed.slice(seen).map((o) => t(WHAT[o.table] ?? o.table)))];
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.base)}
      exiting={FadeOutDown.duration(motion.fast)}
      style={{
        position: 'absolute',
        left: spacing.lg,
        right: spacing.lg,
        bottom: wide ? insets.bottom + spacing.xl : insets.bottom + tabBar.inset + tabBar.height + spacing.md,
        // Desktop web: a centered card instead of edge to edge.
        ...(wide ? { left: '50%', right: undefined, width: layout.sheetMaxWidth, marginLeft: -layout.sheetMaxWidth / 2 } : null),
        backgroundColor: c.dangerSoft,
        borderRadius: radius.md,
        padding: spacing.md,
        gap: spacing.sm,
      }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Icon name="alert" size={icon.md} tone="danger" />
        <View style={{ flex: 1 }}>
          <Text weight="semibold">
            {tp(fresh, '{n} change couldn’t be saved', '{n} changes couldn’t be saved')}
          </Text>
          <Text size="sm" color="textSecondary">
            {kinds.join(', ')} · {failed[failed.length - 1]?.lastError ?? t('rejected by the server')}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button
          title={t('Retry')}
          small
          icon="refresh"
          onPress={() => {
            haptic.tap();
            useQueue.getState().retryFailed();
            void flushQueue();
          }}
          style={{ flex: 1 }}
        />
        <Button
          title={t('Details')}
          small
          variant="secondary"
          onPress={() => {
            useQueue.getState().ackFailed();
            router.push('/profile');
          }}
          style={{ flex: 1 }}
        />
        <Button title={t('Dismiss')} small variant="ghost" onPress={() => useQueue.getState().ackFailed()} />
      </View>
    </Animated.View>
  );
}
