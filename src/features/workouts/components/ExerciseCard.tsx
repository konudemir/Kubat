import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, Divider, IconButton, ListItem, Sheet, Text } from '@/components';
import { confirm } from '@/lib/confirm';
import { useSettings } from '@/lib/settings';
import { formatDuration } from '@/lib/dates';
import { font, spacing, useTheme } from '@/theme';
import { useExerciseSets } from '../api/queries';
import { previousSets } from '../logic/strength';
import { scheduleRestDone } from '../logic/restNotifications';
import { useActiveWorkout } from '../state/active';
import { useRestPrefs } from '../state/restPrefs';
import type { ActiveExercise, SetType } from '../types';
import { SetHeader, SetRow } from './SetRow';

const REST_OPTIONS = [0, 30, 60, 90, 120, 150, 180, 240, 300];

export function ExerciseCard({ ex, workoutId, index, count }: { ex: ActiveExercise; workoutId: string; index: number; count: number }) {
  const { c } = useTheme();
  const unit = useSettings((s) => s.units.weight);
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const restPref = useRestPrefs((s) => s.byExercise[ex.exerciseId]);
  const setRestPref = useRestPrefs((s) => s.setRest);
  const store = useActiveWorkout();
  const history = useExerciseSets(ex.exerciseId);
  const prev = useMemo(
    () => previousSets((history.data ?? []).map((s) => ({ ...s, weight_kg: Number(s.weight_kg) })), workoutId),
    [history.data, workoutId],
  );
  const [menu, setMenu] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<string | null>(null);
  const [restPicker, setRestPicker] = useState(false);
  const [showNotes, setShowNotes] = useState(!!ex.notes);

  const rest = ex.restSeconds ?? restPref ?? defaultRest;

  const onToggle = (setId: string) => {
    const done = store.toggleDone(ex.id, setId);
    if (done) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      if (rest > 0) {
        store.startRest(rest, ex.name);
        void scheduleRestDone(rest, ex.name);
      }
    }
  };

  const setType = (type: SetType) => {
    if (setMenuFor) store.updateSet(ex.id, setMenuFor, { type });
    setSetMenuFor(null);
  };

  return (
    <Card style={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text
          size="lg"
          weight="bold"
          color="accent"
          style={{ flex: 1 }}
          numberOfLines={1}
          onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } })}>
          {ex.name}
        </Text>
        <IconButton icon="timer-outline" color="textSecondary" size={20} onPress={() => setRestPicker(true)} label="Rest timer" />
        <IconButton icon="ellipsis-horizontal" color="textSecondary" onPress={() => setMenu(true)} label="Exercise menu" />
      </View>
      {showNotes ? (
        <TextInput
          value={ex.notes}
          onChangeText={(t) => store.setExerciseNotes(ex.id, t)}
          placeholder="Notes (seat height, grip…)"
          placeholderTextColor={c.textMuted}
          multiline
          style={{ color: c.textSecondary, fontSize: font.sm, paddingVertical: 2 }}
        />
      ) : null}
      <Text size="xs" color="textMuted">
        Rest {rest ? formatDuration(rest) : 'off'}
      </Text>
      <SetHeader unit={unit} />
      {ex.sets.map((s, i) => (
        <SetRow
          key={s.id}
          index={ex.sets.slice(0, i).filter((x) => x.type !== 'warmup').length}
          set={s}
          prev={prev[i] ? { weight_kg: Number(prev[i].weight_kg), reps: prev[i].reps } : undefined}
          unit={unit}
          onChange={(patch) => store.updateSet(ex.id, s.id, patch)}
          onToggle={() => onToggle(s.id)}
          onMenu={() => setSetMenuFor(s.id)}
        />
      ))}
      <Button title="Add set" icon="add" variant="secondary" small onPress={() => store.addSet(ex.id)} />

      <Sheet visible={menu} onClose={() => setMenu(false)} title={ex.name}>
        <ListItem icon="document-text-outline" title={showNotes ? 'Hide notes' : 'Add notes'} onPress={() => (setShowNotes(!showNotes), setMenu(false))} />
        <ListItem icon="arrow-up" title="Move up" onPress={() => (store.moveExercise(ex.id, -1), setMenu(false))} chevron={false} />
        <ListItem icon="arrow-down" title="Move down" onPress={() => (store.moveExercise(ex.id, 1), setMenu(false))} chevron={false} />
        <ListItem icon="information-circle-outline" title="Exercise info & history" onPress={() => (setMenu(false), router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } }))} />
        <Divider />
        <ListItem
          icon="trash-outline"
          danger
          title="Remove exercise"
          onPress={async () => {
            setMenu(false);
            if (!ex.sets.some((s) => s.done) || (await confirm('Remove exercise?', 'Completed sets will be lost.', 'Remove'))) store.removeExercise(ex.id);
          }}
        />
        <Text size="xs" color="textMuted">
          Exercise {index + 1} of {count}
        </Text>
      </Sheet>

      <Sheet visible={!!setMenuFor} onClose={() => setSetMenuFor(null)} title="Set">
        <ListItem title="Normal set" onPress={() => setType('normal')} chevron={false} />
        <ListItem title="Warm-up (W)" onPress={() => setType('warmup')} chevron={false} />
        <ListItem title="Drop set (D)" onPress={() => setType('drop')} chevron={false} />
        <ListItem title="To failure (F)" onPress={() => setType('failure')} chevron={false} />
        <Divider />
        <ListItem
          icon="trash-outline"
          danger
          title="Delete set"
          onPress={() => {
            if (setMenuFor) store.removeSet(ex.id, setMenuFor);
            setSetMenuFor(null);
          }}
        />
      </Sheet>

      <Sheet visible={restPicker} onClose={() => setRestPicker(false)} title={`Rest timer · ${ex.name}`}>
        <Text color="textSecondary">Saved as this exercise&apos;s default.</Text>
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
