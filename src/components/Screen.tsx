import { HeaderHeightContext } from 'expo-router/build/react-navigation/elements/index';
import { useContext } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActiveWorkout } from '@/features/workouts/state/active';
import { centeredColumn, spacing, tabBar, useTheme, useWide } from '@/theme';
import { usePullRefresh } from './usePullRefresh';

/**
 * Bottom padding that keeps content clear of the floating tab bar (and the minimized workout above it).
 * Wide (desktop web) layout: the sidebar holds both, so only normal padding.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  const workout = useActiveWorkout((s) => !!s.workout);
  const wide = useWide();
  if (wide) return insets.bottom + spacing.xxl;
  return insets.bottom + tabBar.inset + tabBar.height + spacing.xl + (workout ? tabBar.workoutBar + spacing.sm : 0);
}

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  /** Pull-to-refresh handler (scroll screens only). */
  onRefresh?: () => void;
  refreshing?: boolean;
  padded?: boolean;
  /** Add top safe-area inset (for screens without a header). */
  safeTop?: boolean;
  /** Screen lives inside the tab navigator: reserve space for the floating bar. */
  tabs?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
};

/** Standard screen container: themed background, padding, optional scroll + refresh. */
export function Screen({ children, scroll = true, onRefresh, refreshing = false, padded = true, safeTop, tabs, contentStyle, footer }: Props) {
  const { c } = useTheme();
  const pull = usePullRefresh(onRefresh, refreshing);
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  // Android edge-to-edge doesn't resize the window for the keyboard: pad for it
  // (offset = header height, since the KAV frame is relative to the screen body).
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // Desktop web: one centered column instead of edge-to-edge content.
  const column = centeredColumn(useWide());
  const pad: ViewStyle = {
    padding: padded ? spacing.lg : 0,
    paddingTop: (padded ? spacing.lg : 0) + (safeTop ? insets.top : 0),
    gap: spacing.lg,
  };
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[pad, { paddingBottom: tabs ? tabSpace : insets.bottom + spacing.xxl }, column, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={c.accent} colors={[c.accent]} progressBackgroundColor={c.surface} />
            ) : undefined
          }>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, column, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={{ paddingBottom: insets.bottom, backgroundColor: c.bg }}><View style={column}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
  );
}

export function Row({ children, gap = spacing.sm, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Spacer() {
  return <View style={{ flex: 1 }} />;
}
