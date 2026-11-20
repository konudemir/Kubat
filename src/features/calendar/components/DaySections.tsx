import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, EmptyState, IconButton, Label, ListItem, Sheet, Text } from '@/components';
import { formatMeasure, useMeasurements } from '@/features/body/api';
import { MEASURES } from '@/features/body/types';
import { deleteWeight } from '@/features/diet/api/mutations';
import { useWeighIns } from '@/features/diet/api/queries';
import { useTemplateExercises, useTemplates, useWorkouts } from '@/features/workouts/api/queries';
import { logPastWorkout } from '@/features/workouts/start';
import { confirm } from '@/lib/confirm';
import type { TemplateRow } from '@/lib/db-types';
import { formatDurationShort, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { formatWeight, lengthUnitFor } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { atTime, workoutsOnDay } from '../logic/calendar';

const TIMES = ['07:00', '12:00', '17:00', '18:00', '19:00', '20:00'];
const DURATIONS = [30, 45, 60, 75, 90];
const pad = (n: number) => String(n).padStart(2, '0');
const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Workouts that started on `date` + "Log a workout" (past days: backdated editor). */
export function DayWorkouts({ date }: { date: string }) {
  const { c } = useTheme();
  const unit = useSettings((s) => s.units.weight);
  const workouts = useWorkouts();
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const list = useMemo(() => workoutsOnDay(workouts.data ?? [], date), [workouts.data, date]);
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState('18:00');
  const [mins, setMins] = useState(60);
  const [tpl, setTpl] = useState<TemplateRow | null>(null);
  const isFuture = date > today();

  const start = () => {
    setOpen(false);
    void logPastWorkout(atTime(date, time), mins, tpl ?? undefined, rows.data ?? []);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Label style={{ flex: 1 }}>Workouts</Label>
        {!isFuture ? <Button title="Log workout" icon="add" small variant="ghost" onPress={() => setOpen(true)} /> : null}
      </View>
      {list.length === 0 ? (
        <Card>
          <Text size="sm" color="textSecondary">
            {isFuture ? 'Nothing planned.' : 'No workout this day.'}
          </Text>
        </Card>
      ) : (
        list.map((w) => (
          <Card key={w.id} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ width: 40, height: 40, borderRadius: radius.lg, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="barbell" size={20} color={c.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text weight="bold" numberOfLines={1}>
                  {w.name}
                </Text>
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                  {timeOf(w.started_at)} · {formatDurationShort(w.duration_seconds)} · {formatWeight(Number(w.total_volume_kg), unit, 0)} · {w.total_sets} sets
                  {w.pr_count ? ` · ${w.pr_count} PR` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
            </View>
          </Card>
        ))
      )}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Log a workout" subtitle="Pick a routine, time and length — then tick the sets you did.">
        <Label>Routine</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Chip label="Empty" selected={!tpl} onPress={() => setTpl(null)} />
          {(templates.data ?? []).map((t) => (
            <Chip key={t.id} label={t.name} selected={tpl?.id === t.id} onPress={() => setTpl(t)} />
          ))}
        </View>
        <Label>Started at</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {TIMES.map((t) => (
            <Chip key={t} label={t} selected={time === t} onPress={() => setTime(t)} />
          ))}
        </View>
        <Label>Duration</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {DURATIONS.map((m) => (
            <Chip key={m} label={`${m} min`} selected={mins === m} onPress={() => setMins(m)} />
          ))}
        </View>
        <Button title="Continue" icon="arrow-forward" onPress={start} style={{ marginTop: spacing.sm }} />
      </Sheet>
    </View>
  );
}

/** Weigh-in + measurements logged on `date`, with edit/delete. */
export function DayBody({ date }: { date: string }) {
  const unit = useSettings((s) => s.units.weight);
  const lu = lengthUnitFor(unit);
  const weigh = useWeighIns();
  const meas = useMeasurements();
  const w = useMemo(() => [...(weigh.data ?? [])].reverse().find((x) => x.date === date), [weigh.data, date]);
  const m = useMemo(() => (meas.data ?? []).find((x) => x.date === date), [meas.data, date]);
  const values = m ? MEASURES.filter((k) => m[k.key] !== null && m[k.key] !== undefined) : [];
  return (
    <View style={{ gap: spacing.sm }}>
      <Label>Body</Label>
      <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
        {w ? (
          <ListItem
            icon="scale-outline"
            tint="fat"
            tinted
            title={formatWeight(Number(w.weight_kg), unit)}
            subtitle="Weigh-in"
            onPress={() => router.push({ pathname: '/diet/weight', params: { date } })}
            right={<IconButton icon="trash-outline" color="textSecondary" size={18} onPress={async () => (await confirm('Delete weigh-in?')) && deleteWeight(w.id)} label="Delete weigh-in" />}
            chevron={false}
          />
        ) : (
          <ListItem icon="scale-outline" tint="fat" tinted title="Log weigh-in" onPress={() => router.push({ pathname: '/diet/weight', params: { date } })} />
        )}
        {values.length ? (
          <ListItem
            icon="body-outline"
            tint="fat"
            tinted
            title="Measurements"
            subtitle={values.map((k) => `${k.label} ${formatMeasure(Number(m![k.key]), k.kind, lu)}`).join(' · ')}
            onPress={() => router.push({ pathname: '/body/log', params: { date } })}
          />
        ) : (
          <ListItem icon="body-outline" tint="fat" tinted title="Log measurements" onPress={() => router.push({ pathname: '/body/log', params: { date } })} />
        )}
      </Card>
    </View>
  );
}

export function DayEmptyHint() {
  return <EmptyState compact icon="calendar-outline" title="Nothing logged" message="Use the buttons above to add anything to this day." />;
}
