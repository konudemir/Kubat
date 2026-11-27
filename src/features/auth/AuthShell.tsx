import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BullMark, Text } from '@/components';
import { Wordmark } from '@/features/onboarding/components/Bits';
import { centeredColumn, layout, spacing, useTheme, useWide } from '@/theme';

/** Shared layout for sign-in / sign-up / reset screens. Pads for the keyboard on both platforms (Android is edge-to-edge). */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const column = centeredColumn(useWide(), layout.formMaxWidth);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ flexGrow: 1, justifyContent: 'center', padding: spacing.xl, paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }, column]}>
        <View style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg }}>
          <BullMark size={72} />
          <Wordmark />
          <Text size="xl" weight="bold" style={{ marginTop: spacing.md }}>
            {title}
          </Text>
          {subtitle ? (
            <Text color="textSecondary" align="center">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
