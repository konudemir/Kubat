import { Pressable, ScrollView, View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';
import { Text } from './Text';

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: spacing.md,
        height: 34,
        justifyContent: 'center',
        borderRadius: radius.pill,
        backgroundColor: selected ? c.accentSoft : c.surfaceRaised,
        borderWidth: 1,
        borderColor: selected ? c.accent : c.border,
      }}>
      <Text size="sm" weight={selected ? 'semibold' : 'regular'} color={selected ? 'accent' : 'textSecondary'}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Horizontal scrollable chip row. */
export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}>
      {children}
    </ScrollView>
  );
}

/** Segmented control for 2-4 options. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceRaised, borderRadius: radius.md, padding: 3 }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              height: 38,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.sm,
              backgroundColor: sel ? c.accent : c.transparent,
            }}>
            <Text size="sm" weight="semibold" color={sel ? 'onAccent' : 'textSecondary'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
