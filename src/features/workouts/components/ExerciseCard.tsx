import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Button, Card, Divider, Icon, IconButton, ListItem, Sheet, Text, useFontStyle } from '@/components';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { trimNumber, weightToDisplay } from '@/lib/units';
import { font, icon, motion, radius, spacing, useTheme } from '@/theme';
import { useExerciseSets } from '../api/queries';
import { estimate1RM, historicBest, previousForSets, previousSets, prIndex } from '../logic/strength';
import { scheduleRestDone } from '../logic/restNotifications';
import { useActiveWorkout } from '../state/active';
import { useRestPrefs } from '../state/restPrefs';
import type { ActiveExercise, SetType } from '../types';
import { SetHeader, SetRow } from './SetRow';

const REST_OPTIONS = [0, 30, 60, 90, 120, 150, 180, 240, 300];

export function ExerciseCard({ ex, workoutId, index, count }: { ex: ActiveExercise; workoutId: string; index: number; count: number }) {
  const { c } = useTheme();
  const notesFont = useFontStyle('regular');
  const unit = useSettings((s) => s.units.weight);
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const restPref = useRestPrefs((s) => s.byExercise[ex.exerciseId]);
  const setRestPref = useRestPrefs((s) => s.setRest);
  const store = useActiveWorkout();
  const history = useExerciseSets(ex.exerciseId);
  const past = useMemo(() => (history.data ?? []).filter((s) => s.workout_id !== workoutId).map((s) => ({ ...s, weight_kg: Number(s.weight_kg) })), [history.data, workoutId]);
  const prevSession = useMemo(() => previousSets(past), [past]);
  const prevFor = previousForSets(prevSession, ex.sets);
  const best = useMemo(() => historicBest(past), [past]);
  // Live PR marker: the best completed working set that beats every earlier session.
  const doneSets = ex.sets.map((s) => (s.done && s.weightKg && s.reps ? { weight_kg: s.weightKg, reps: s.reps, set_type: s.type } : { weight_kg: 0, reps: 0, set_type: s.type }));
  const prAt = prIndex(doneSets, best);

  const [menu, setMenu] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<string | null>(null);
  const [restPicker, setRestPicker] = useState(false);
  const [showNotes, setShowNotes] = useState(!!ex.notes);

  const rest = ex.restSeconds ?? restPref ?? defaultRest;

  const onToggle = (setId: string) => {
    const done = store.toggleDone(ex.id, setId);
    if (!done) return;
    haptic.success();
    const s = useActiveWorkout.getState().workout?.exercises.find((e) => e.id === ex.id)?.sets.find((x) => x.id === setId);
    if (s && s.type !== 'warmup' && best !== null && s.weightKg && s.reps && estimate1RM(s.weightKg, s.reps) > best + 1e-9) {
      toast.success(`New PR · ${ex.name} ${trimNumber(weightToDisplay(s.weightKg, unit), 1)} ${unit} × ${s.reps}`);
    }
    if (rest > 0) {
      store.startRest(rest, ex.name);
      void scheduleRestDone(rest, ex.name);
    }
  };

  const setType = (type: SetType) => {
    if (setMenuFor) store.updateSet(ex.id, setMenuFor, { type });
    setSetMenuFor(null);
  };

  let working = 0;
  return (
    <Card padded={false} style={{ paddingVertical: spacing.md, paddingHorizontal: spacing.sm, gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.sm, gap: spacing.xs }}>
        <Pressable
          style={({ pressed }) => ({ flex: 1, paddingVertical: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}
          onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } })}
          accessibilityRole="link">
          <Text size="md" weight="semibold" numberOfLines={2}>
            {ex.name}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setRestPicker(true)}
          accessibilityRole="button"
          accessibilityLabel={`Rest timer ${rest ? formatDuration(rest) : 'off'}`}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            minHeight: spacing.xxl,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.sm,
            backgroundColor: c.surfaceRaised,
            opacity: pressed ? motion.pressedOpacity : 1,
          })}>
          <Icon name="timer" size={icon.sm} tone="textSecondary" />
          <Text size="xs" weight="medium" color="textSecondary">
            {rest ? formatDuration(rest) : 'Off'}
          </Text>
        </Pressable>
        <IconButton icon="more" color="textSecondary" onPress={() => setMenu(true)} label="Exercise menu" />
      </View>
      {showNotes ? (
        <TextInput
          value={ex.notes}
          onChangeText={(t) => store.setExerciseNotes(ex.id, t)}
          placeholder="Notes (seat height, grip…)"
          placeholderTextColor={c.textMuted}
          multiline
          style={[{ color: c.textSecondary, fontSize: font.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs }, notesFont]}
        />
      ) : null}
      <SetHeader unit={unit} />
      {ex.sets.map((s, i) => {
        const p = prevFor[i];
        const n = s.type === 'warmup' ? 0 : working++;
        return (
          <SetRow
            key={s.id}
            index={n}
            set={s}
            pr={i === prAt}
            prev={p ? { weight_kg: Number(p.weight_kg), reps: p.reps } : undefined}
            unit={unit}
            onChange={(patch) => store.updateSet(ex.id, s.id, patch)}
            onToggle={() => onToggle(s.id)}
            onMenu={() => setSetMenuFor(s.id)}
          />
        );
      })}
      <View style={{ paddingHorizontal: spacing.sm, paddingTop: spacing.xs }}>
        <Button title="Add set" icon="plus" variant="secondary" small onPress={() => store.addSet(ex.id)} />
      </View>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={ex.name} subtitle={`Exercise ${index + 1} of ${count}`}>
        <ListItem icon="file-text" title={showNotes ? 'Hide notes' : 'Add notes'} onPress={() => (setShowNotes(!showNotes), setMenu(false))} chevron={false} />
        <ListItem icon="arrow-up" title="Move up" onPress={() => (store.moveExercise(ex.id, -1), setMenu(false))} chevron={false} />
        <ListItem icon="arrow-down" title="Move down" onPress={() => (store.moveExercise(ex.id, 1), setMenu(false))} chevron={false} />
        <ListItem icon="info" title="Exercise info & history" onPress={() => (setMenu(false), router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } }))} />
        <Divider />
        <ListItem
          icon="trash"
          danger
          title="Remove exercise"
          chevron={false}
          onPress={async () => {
            setMenu(false);
            if (!ex.sets.some((s) => s.done) || (await confirm('Remove exercise?', 'Completed sets will be lost.', 'Remove'))) store.removeExercise(ex.id);
          }}
        />
      </Sheet>

      <Sheet visible={!!setMenuFor} onClose={() => setSetMenuFor(null)} title="Set type">
        <ListItem title="Normal" onPress={() => setType('normal')} chevron={false} />
        <ListItem title="Warm-up" value="W" onPress={() => setType('warmup')} chevron={false} />
        <ListItem title="Drop set" value="D" onPress={() => setType('drop')} chevron={false} />
        <ListItem title="To failure" value="F" onPress={() => setType('failure')} chevron={false} />
        <Divider />
        <ListItem
          icon="trash"
          danger
          title="Delete set"
          chevron={false}
          onPress={() => {
            if (setMenuFor) store.removeSet(ex.id, setMenuFor);
            setSetMenuFor(null);
          }}
        />
      </Sheet>

      <Sheet visible={restPicker} onClose={() => setRestPicker(false)} title="Rest timer" subtitle={`${ex.name} · saved as this exercise's default`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {REST_OPTIONS.map((s) => (
            <Button
              key={s}
              title={s ? formatDuration(s) : 'Off'}
              variant={s === rest ? 'primary' : 'secondary'}
              small
              onPress={() => {
                store.setExerciseRest(ex.id, s);
                setRestPref(ex.exerciseId, s);
                setRestPicker(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </Card>
  );
}
