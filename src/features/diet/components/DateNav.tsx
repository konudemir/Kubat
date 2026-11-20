import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { IconButton, Text } from '@/components';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { addDays, formatDayLabel } from '@/lib/dates';
import { spacing } from '@/theme';

/** "‹  Today  ›" with a calendar picker on tap. */
export function DateNav({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="chevron-back" onPress={() => onChange(addDays(day, -1))} label="Previous day" />
      <Pressable onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.sm }}>
        <Text size="lg" weight="bold">
          {formatDayLabel(day)}
        </Text>
        <Text color="textMuted" size="sm">
          ▾
        </Text>
      </Pressable>
      <IconButton icon="chevron-forward" onPress={() => onChange(addDays(day, 1))} label="Next day" />
      <DayPickerSheet visible={open} value={day} onSelect={onChange} onClose={() => setOpen(false)} />
    </View>
  );
}
