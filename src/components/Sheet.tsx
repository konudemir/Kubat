import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { centeredColumn, layout, motion, radius, spacing, useTheme, useWide } from '@/theme';
import { IconButton } from './Button';
import { Text } from './Text';
import { t } from '@/lib/i18n';

const DISMISS_DRAG = 90;
const DISMISS_VELOCITY = 900;

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  scroll?: boolean;
  /** Hide the close (×) button — drag/backdrop still close. */
  hideClose?: boolean;
};

/**
 * Bottom sheet: spring slide-in, dimmed backdrop, drag the handle/header down
 * to dismiss. Controlled by `visible`; stays mounted while animating out.
 * Built with reanimated + gesture-handler (no extra native module).
 */
export function Sheet({ visible, onClose, title, subtitle, children, scroll = true, hideClose }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const reduce = useReducedMotion();
  // Desktop web: a centered panel instead of a full-width sheet.
  const column = centeredColumn(useWide(), layout.sheetMaxWidth);
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const sheetH = useSharedValue(winH);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      drag.value = 0;
      progress.value = reduce ? withTiming(1, { duration: motion.fast }) : withSpring(1, motion.spring);
    } else {
      progress.value = withTiming(0, { duration: motion.fast, easing: Easing.in(Easing.quad) }, (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, mounted, reduce, progress, drag]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > DISMISS_DRAG || e.velocityY > DISMISS_VELOCITY) scheduleOnRN(onClose);
      else drag.set(withSpring(0, motion.spring));
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * sheetH.value + drag.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }} pointerEvents={visible ? 'auto' : 'none'}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.overlay }, backdropStyle]}>
            <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t('Close')} />
          </Animated.View>
          <Animated.View
            onLayout={(e) => {
              sheetH.value = e.nativeEvent.layout.height;
            }}
            style={[
              {
                maxHeight: '90%',
                backgroundColor: c.surface,
                borderTopLeftRadius: radius.lg,
                borderTopRightRadius: radius.lg,
                paddingBottom: insets.bottom + spacing.md,
              },
              column,
              sheetStyle,
            ]}>
            <GestureDetector gesture={pan}>
              <View collapsable={false}>
                <View style={{ alignItems: 'center', paddingTop: spacing.sm }}>
                  <View style={{ width: spacing.xxl, height: spacing.xs, borderRadius: radius.pill, backgroundColor: c.surfaceRaised }} />
                </View>
                {title || !hideClose ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.xl, paddingRight: spacing.sm, paddingTop: spacing.xs }}>
                    <View style={{ flex: 1 }}>
                      {title ? (
                        <Text size="lg" weight="semibold">
                          {title}
                        </Text>
                      ) : null}
                      {subtitle ? (
                        <Text size="sm" color="textSecondary">
                          {subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {hideClose ? null : <IconButton icon="x" onPress={onClose} label={t('Close')} color="textSecondary" />}
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            {scroll ? (
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.xl, paddingTop: spacing.md, gap: spacing.md }}>
                {children}
              </ScrollView>
            ) : (
              <View style={{ padding: spacing.xl, paddingTop: spacing.md, gap: spacing.md, flexShrink: 1 }}>{children}</View>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
