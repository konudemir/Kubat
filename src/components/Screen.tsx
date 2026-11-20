import { RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, tabBar, useTheme } from '@/theme';

/** Bottom padding that keeps content clear of the floating tab bar. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + tabBar.inset + tabBar.height + spacing.xl;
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
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const pad: ViewStyle = {
    padding: padded ? spacing.lg : 0,
    paddingTop: (padded ? spacing.lg : 0) + (safeTop ? insets.top : 0),
    gap: spacing.lg,
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[pad, { paddingBottom: tabs ? tabSpace : insets.bottom + spacing.xxxl * 2 }, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} colors={[c.accent]} progressBackgroundColor={c.surface} />
            ) : undefined
          }>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={{ paddingBottom: insets.bottom, backgroundColor: c.surface }}>{footer}</View> : null}
    </View>
  );
}

export function Row({ children, gap = spacing.sm, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Spacer() {
  return <View style={{ flex: 1 }} />;
}
