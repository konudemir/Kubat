import { useState } from 'react';
import { View } from 'react-native';

import { Icon, IconButton, Text } from '@/components';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { addDays, formatDayLabel } from '@/lib/dates';
import { icon, motion, spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';

/** Previous / day name / next, with a calendar picker on tap. */
export function DateNav({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="chevron-left" onPress={() => onChange(addDays(day, -1))} label={t('Previous day')} />
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('{day}, choose a day', { day: formatDayLabel(day) })}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <Text weight="semibold">{formatDayLabel(day)}</Text>
        <Icon name="chevron-down" size={icon.sm} tone="textSecondary" />
      </Pressable>
      <IconButton icon="chevron-right" onPress={() => onChange(addDays(day, 1))} label={t('Next day')} />
      <DayPickerSheet visible={open} value={day} onSelect={onChange} onClose={() => setOpen(false)} />
    </View>
  );
}
