import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Chip, ListItem, Sheet, Text } from '@/components';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { spacing, useTheme } from '@/theme';
import { cancelWeighReminder, formatTime, reminderTimes, scheduleWeighReminder } from '../reminder';

/** "Daily weigh-in reminder" row: switch + time (weight screen, Profile → Preferences). */
export function WeighReminderRow() {
  const { c } = useTheme();
  const r = useSettings((s) => s.weighReminder);
  const set = useSettings((s) => s.set);
  const [pick, setPick] = useState(false);

  const enable = async (on: boolean, hour = r.hour, minute = r.minute) => {
    if (!on) {
      set({ weighReminder: { ...r, enabled: false } });
      await cancelWeighReminder();
      return;
    }
    const ok = await scheduleWeighReminder(hour, minute);
    if (!ok) {
      set({ weighReminder: { ...r, enabled: false } });
      toast.error('Allow notifications for Kubat in your phone settings to get reminders');
      return;
    }
    set({ weighReminder: { enabled: true, hour, minute } });
    toast.success(`Reminder set for ${formatTime(hour, minute)} every day`);
  };

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ListItem
            icon="bell"
            title="Daily weigh-in reminder"
            subtitle={r.enabled ? `Every day at ${formatTime(r.hour, r.minute)} · tap to change` : 'Off'}
            chevron={false}
            onPress={r.enabled ? () => setPick(true) : undefined}
          />
        </View>
        <Switch value={r.enabled} onValueChange={(v) => void enable(v)} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.white} accessibilityLabel="Daily weigh-in reminder" />
      </View>
      <Sheet visible={pick} onClose={() => setPick(false)} title="Reminder time">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {reminderTimes().map((t) => (
            <Chip
              key={formatTime(t.hour, t.minute)}
              label={formatTime(t.hour, t.minute)}
              selected={t.hour === r.hour && t.minute === r.minute}
              onPress={() => {
                setPick(false);
                void enable(true, t.hour, t.minute);
              }}
            />
          ))}
        </View>
        <Text size="xs" color="textMuted">
          Pick a time shortly after you usually get up.
        </Text>
      </Sheet>
    </>
  );
}
