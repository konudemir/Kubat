import { useState } from 'react';
import { View } from 'react-native';

import { CalendarSheet, Card, ListItem, NumberCell, Rows, Text } from '@/components';
import { formatDayLabel, toDay, today } from '@/lib/dates';
import { spacing } from '@/theme';
import { useActiveWorkout } from '../state/active';

/** Date, start time and duration of a past or edited workout (they decide which day its sets land on). */
export function PastWorkoutTiming() {
  const w = useActiveWorkout((s) => s.workout);
  const [pick, setPick] = useState(false);
  if (!w) return null;
  const start = new Date(w.startedAt);
  const minutes = Math.round((w.durationOverride ?? 0) / 60);
  const set = (patch: Partial<typeof w>) => useActiveWorkout.setState({ workout: { ...w, ...patch } });
  const hhmm = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;

  const setTime = (t: string) => {
    const m = /^(\d{1,2}):?(\d{2})$/.exec(t.trim());
    if (!m) return;
    const h = Math.min(23, Number(m[1]));
    const mi = Math.min(59, Number(m[2]));
    const d = new Date(start);
    d.setHours(h, mi, 0, 0);
    set({ startedAt: d.getTime() });
  };

  return (
    <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
      <Rows inset>
        <ListItem icon="calendar" title="Date" value={formatDayLabel(toDay(start))} onPress={() => setPick(true)} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}>
          <Text style={{ flex: 1 }}>Start time</Text>
          <NumberCell width={76} decimal={false} value={hhmm.replace(':', '')} display={hhmm} onChangeText={setTime} accessibilityLabel="Start time, hours and minutes" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}>
          <Text style={{ flex: 1 }}>Duration (min)</Text>
          <NumberCell
            width={76}
            decimal={false}
            value={String(minutes)}
            onChangeText={(t) => {
              const n = parseInt(t, 10);
              if (Number.isFinite(n) && n > 0) set({ durationOverride: Math.min(600, n) * 60 });
            }}
            accessibilityLabel="Duration in minutes"
          />
        </View>
      </Rows>
      <CalendarSheet
        visible={pick}
        value={toDay(start)}
        maxDay={today()}
        title="Workout date"
        onSelect={(day) => {
          const [y, mo, d] = day.split('-').map(Number);
          const n = new Date(start);
          n.setFullYear(y, mo - 1, d);
          set({ startedAt: n.getTime() });
        }}
        onClose={() => setPick(false)}
      />
    </Card>
  );
}
