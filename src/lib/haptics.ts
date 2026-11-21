/** Tiny wrappers around expo-haptics that never throw (web/tests/no vibrator). */
import * as Haptics from 'expo-haptics';

const safe = (p: Promise<void>) => void p.catch(() => {});

/** A save often fires both a success haptic and a success toast — only buzz once. */
let lastSuccess = 0;
const SUCCESS_DEDUPE_MS = 400;

export const haptic = {
  /** Light tap: primary buttons, tiles, tab changes. */
  tap: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Kept for compatibility: same as tap (one light impact for every tap). */
  medium: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Selection tick: pickers, rulers, segmented controls. */
  select: () => safe(Haptics.selectionAsync()),
  /** Saves, completed sets, PRs (every success toast fires this too). */
  success: () => {
    const now = Date.now();
    if (now - lastSuccess < SUCCESS_DEDUPE_MS) return;
    lastSuccess = now;
    safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  warning: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
