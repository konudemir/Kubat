/** Tiny wrappers around expo-haptics that never throw (web/tests/no vibrator). */
import * as Haptics from 'expo-haptics';

const safe = (p: Promise<void>) => void p.catch(() => {});

export const haptic = {
  /** Light tap: primary buttons, tiles, tab changes. */
  tap: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Medium impact: the + button, drag thresholds. */
  medium: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Selection tick: pickers, rulers, segmented controls. */
  select: () => safe(Haptics.selectionAsync()),
  success: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
