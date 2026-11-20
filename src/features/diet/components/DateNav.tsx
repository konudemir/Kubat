import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { CalendarSheet, IconButton, Text } from '@/components';
import { addDays, formatDayLabel } from '@/lib/dates';
import { spacing } from '@/theme';

/** "‹  Today  ›" with a calendar picker on tap. */
export function DateNav({ day, onChange, marked }: { day: string; onChange: (d: string) => void; marked?: Set<string> }) {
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
      <CalendarSheet visible={open} value={day} onSelect={onChange} onClose={() => setOpen(false)} marked={marked} />
    </View>
  );
}
