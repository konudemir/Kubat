import { View } from 'react-native';

import { Icon, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { icon, motion, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';

/** "Save as regular meal" checkbox (one per meal on Review). */
export function SaveAsMealCheck({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label ?? t('Save as regular meal')}
      onPress={() => {
        haptic.select();
        onChange(!value);
      }}
      hitSlop={spacing.xs}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
      <View
        style={{
          width: icon.md + spacing.xs,
          height: icon.md + spacing.xs,
          borderRadius: radius.sm / 2,
          borderWidth: 1.5,
          borderColor: value ? c.text : c.textMuted,
          backgroundColor: value ? c.text : c.transparent,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {value ? <Icon name="check" size={icon.sm} color={c.bg} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text>{label ?? t('Save as regular meal')}</Text>
        <Text size="xs" color="textSecondary">
          {t('Adds it to Saved meals so you can log it again in one tap')}
        </Text>
      </View>
    </Pressable>
  );
}
