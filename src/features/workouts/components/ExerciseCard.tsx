import { memo, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Card, Divider, Icon, IconButton, ListItem, Sheet, Text, useFontStyle } from '@/components';
import { confirm } from '@/lib/confirm';
import { formatDuration } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { weightToDisplay } from '@/lib/units';
import { font, icon, motion, radius, spacing, useTheme } from '@/theme';
import { useExerciseSets } from '../api/queries';
import { previousForSets, previousSets } from '../logic/strength';
import { bestScore, prIndexFor, setLabel, setScore } from '../logic/tracking';
import { scheduleRestDone } from '../logic/restNotifications';
import { useActiveWorkout } from '../state/active';
import { useRestPrefs } from '../state/restPrefs';
import type { ActiveExercise, SetType } from '../types';
import { otherUnit } from '../logic/weightUnit';
import { useExerciseUnit } from '../useExerciseUnit';
import { PlateCalculatorSheet } from './PlateCalculatorSheet';
import { ExerciseAlternatives } from './AlternativesEditor';
import { AlternativeIndicator, ExerciseSwitcher } from './ExerciseSwitcher';
import { SetHeader, SetRow } from './SetRow';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

const REST_OPTIONS = [0, 30, 60, 90, 120, 150, 180, 240, 300];

/**
 * One exercise of the live workout. Memoized with plain props: typing in one card
 * must not redraw the others, so read the store with getState(), never subscribe to all of it.
 */
export const ExerciseCard = memo(ExerciseCardView);

function ExerciseCardView({
  ex,
  workoutId,
  index,
  count,
  supersetLabel,
  restAfter,
  canLinkNext,
}: {
  ex: ActiveExercise;
  workoutId: string;
  index: number;
  count: number;
  /** Superset letter (null = not in one). */
  supersetLabel: string | null;
  /** Superset: rest starts after this exercise. */
  restAfter: boolean;
  /** There is a next exercise to superset with. */
  canLinkNext: boolean;
}) {
  const { c } = useTheme();
  const notesFont = useFontStyle('regular');
  const distanceUnit = useSettings((s) => s.units.distance);
  const unit = useExerciseUnit(ex.exerciseId);
  const units = { weight: unit, distance: distanceUnit };
  const switchUnit = () => useRestPrefs.getState().setUnit(ex.exerciseId, otherUnit(unit));
  const tracking = ex.tracking ?? 'weight_reps';
  const defaultRest = useSettings((s) => s.defaultRestSeconds);
  const restPref = useRestPrefs((s) => s.byExercise[ex.exerciseId]);
  const setRestPref = useRestPrefs((s) => s.setRest);
  const superset = supersetLabel === null ? null : { label: supersetLabel, restAfter };
  const store = useActiveWorkout.getState();
  const history = useExerciseSets(ex.exerciseId);
  const past = useMemo(
    () =>
      (history.data ?? [])
        .filter((s) => s.workout_id !== workoutId)
        .map((s) => ({ ...s, weight_kg: Number(s.weight_kg), distance_m: s.distance_m === null || s.distance_m === undefined ? null : Number(s.distance_m) })),
    [history.data, workoutId],
  );
  const prevSession = useMemo(() => previousSets(past), [past]);
  const prevFor = previousForSets(prevSession, ex.sets);
  const best = useMemo(() => bestScore(tracking, past), [past, tracking]);
  // Live PR marker: the best completed working set that beats every earlier session.
  const values = (x: (typeof ex.sets)[number]) => ({ weight_kg: x.weightKg, reps: x.reps, duration_seconds: x.durationSec ?? null, distance_m: x.distanceM ?? null, set_type: x.type });
  const doneSets = ex.sets.map((x) => (x.done ? values(x) : { weight_kg: 0, reps: 0, set_type: x.type }));
  const prAt = prIndexFor(tracking, doneSets, best);

  const [menu, setMenu] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<string | null>(null);
  const [restPicker, setRestPicker] = useState(false);
  const [showNotes, setShowNotes] = useState(!!ex.notes);
  const [plates, setPlates] = useState(false);
  const [altsOpen, setAltsOpen] = useState(false);
  const [plateOpen, setPlateOpen] = useState(0);
  const plateStart = (ex.sets.find((x) => !x.done && x.weightKg) ?? [...ex.sets].reverse().find((x) => x.weightKg))?.weightKg ?? null;

  const rest = ex.restSeconds ?? restPref ?? defaultRest;

  const onToggle = (setId: string) => {
    const done = store.toggleDone(ex.id, setId);
    if (!done) return;
    haptic.success();
    const s = useActiveWorkout.getState().workout?.exercises.find((e) => e.id === ex.id)?.sets.find((x) => x.id === setId);
    if (s && best !== null && setScore(tracking, values(s)) > best + 1e-9) {
      toast.success(`${t('New PR')} · ${ex.name} ${setLabel(tracking, values(s), units.weight, units.distance)}`);
    }
    // Supersets: no rest between the exercises of a round, only after the last one.
    if (superset && !superset.restAfter) return;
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
    <ExerciseSwitcher ex={ex}>
      <Card padded={false} style={{ paddingVertical: spacing.md, paddingHorizontal: spacing.sm, gap: spacing.xs }}>
        {superset ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.workouts }} /> : null}
        {superset ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.sm }}>
            <Icon name="link" size={icon.sm} tone="workouts" />
            <Text size="xs" weight="semibold" color="workouts">
              {t('Superset {letter}', { letter: superset.label })}
              {superset.restAfter ? ` · ${t('rest after this one')}` : ` · ${t('no rest, go to the next exercise')}`}
            </Text>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.sm, gap: spacing.xs }}>
          <Pressable
            style={({ pressed }) => ({ flex: 1, paddingVertical: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}
            onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } })}
            accessibilityRole="link">
            <Text size="md" weight="semibold" numberOfLines={2}>
              {ex.name}
            </Text>
            <AlternativeIndicator ex={ex} />
          </Pressable>
          <Pressable
            onPress={() => setRestPicker(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t('Rest timer')} ${rest ? formatDuration(rest) : t('off')}`}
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
              {rest ? formatDuration(rest) : t('Off')}
            </Text>
          </Pressable>
          <IconButton icon="more" color="textSecondary" onPress={() => setMenu(true)} label={t('Exercise menu')} />
        </View>
        {showNotes ? (
          <TextInput
            value={ex.notes}
            onChangeText={(tv) => store.setExerciseNotes(ex.id, tv)}
            placeholder={t('Notes (seat height, grip…)')}
            placeholderTextColor={c.textMuted}
            multiline
            style={[{ color: c.textSecondary, fontSize: font.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs }, notesFont]}
          />
        ) : null}
        <SetHeader tracking={tracking} units={units} onSwitchUnit={switchUnit} />
        {ex.sets.map((s, i) => {
          const p = prevFor[i];
          const n = s.type === 'warmup' ? 0 : working++;
          return (
            <SetRow
              key={s.id}
              index={n}
              set={s}
              pr={i === prAt}
              prev={p ? { weight_kg: Number(p.weight_kg), reps: p.reps, duration_seconds: p.duration_seconds ?? null, distance_m: p.distance_m ?? null, set_type: p.set_type } : undefined}
              units={units}
              tracking={tracking}
              onChange={(patch) => store.updateSet(ex.id, s.id, patch)}
              onToggle={() => onToggle(s.id)}
              onMenu={() => setSetMenuFor(s.id)}
            />
          );
        })}
        <View style={{ paddingHorizontal: spacing.sm, paddingTop: spacing.xs, gap: spacing.xs }}>
          <Button title={t('Add set')} icon="plus" variant="secondary" small onPress={() => store.addSet(ex.id)} />
          <Text size="xs" color="textMuted" align="center">
            {t('Tap a set number for warm-up, drop set or failure')}
          </Text>
        </View>

        <Sheet visible={menu} onClose={() => setMenu(false)} title={ex.name} subtitle={t('Exercise {n} of {total}', { n: index + 1, total: count })}>
          <ListItem icon="file-text" title={showNotes ? t('Hide notes') : t('Add notes')} onPress={() => (setShowNotes(!showNotes), setMenu(false))} chevron={false} />
          {tracking === 'weight_reps' ? (
            <ListItem icon="calculator" title={t('Plate calculator')} subtitle={t('Which plates go on each side')} onPress={() => (setMenu(false), setPlateOpen(plateOpen + 1), setPlates(true))} chevron={false} />
          ) : null}
          {tracking === 'weight_reps' || tracking === 'bodyweight' ? (
            <ListItem icon="dumbbell" title={t('Weight unit')} subtitle={t('Saved for this exercise. Tap to switch.')} value={unit} onPress={switchUnit} chevron={false} />
          ) : null}
          <ListItem icon="swap" title={t('Alternatives')} subtitle={t('Exercises to swipe to when a machine is busy')} onPress={() => (setMenu(false), setAltsOpen(true))} chevron={false} />
          <ListItem icon="flame" title={t('Add warm-up set')} subtitle={t('About half your working weight')} onPress={() => (store.addWarmupSet(ex.id, unit), setMenu(false))} chevron={false} />
          {canLinkNext ? (
            <ListItem
              icon="link"
              title={superset ? t('Add next exercise to this superset') : t('Superset with next exercise')}
              subtitle={t('Do them back to back; rest after the round')}
              onPress={() => (store.linkWithNext(ex.id), setMenu(false))}
              chevron={false}
            />
          ) : null}
          {superset ? <ListItem icon="unlink" title={t('Remove from superset')} onPress={() => (store.unlinkSuperset(ex.id), setMenu(false))} chevron={false} /> : null}
          <ListItem icon="arrow-up" title={t('Move up')} onPress={() => (store.moveExercise(ex.id, -1), setMenu(false))} chevron={false} />
          <ListItem icon="arrow-down" title={t('Move down')} onPress={() => (store.moveExercise(ex.id, 1), setMenu(false))} chevron={false} />
          <ListItem icon="info" title={t('Exercise info & history')} onPress={() => (setMenu(false), router.push({ pathname: '/exercises/[id]', params: { id: ex.exerciseId } }))} />
          <Divider />
          <ListItem
            icon="trash"
            danger
            title={t('Remove exercise')}
            chevron={false}
            onPress={async () => {
              setMenu(false);
              if (!ex.sets.some((s) => s.done) || (await confirm(t('Remove exercise?'), t('Completed sets will be lost.'), t('Remove')))) store.removeExercise(ex.id);
            }}
          />
        </Sheet>

        {plateOpen ? (
          <PlateCalculatorSheet key={plateOpen} visible={plates} onClose={() => setPlates(false)} unit={units.weight} initial={plateStart === null ? null : weightToDisplay(plateStart, units.weight)} />
        ) : null}

        <Sheet visible={!!setMenuFor} onClose={() => setSetMenuFor(null)} title={t('Set type')} subtitle={t('Warm-ups don\'t count toward volume or records')}>
          <ListItem title={t('Normal')} subtitle={t('A regular working set')} onPress={() => setType('normal')} chevron={false} />
          <ListItem title={t('Warm-up')} subtitle={t('Lighter prep set')} value="W" onPress={() => setType('warmup')} chevron={false} />
          <ListItem title={t('Drop set')} subtitle={t('Straight after the previous set, lighter weight')} value="D" onPress={() => setType('drop')} chevron={false} />
          <ListItem title={t('To failure')} subtitle={t('Last rep you could do with good form')} value="F" onPress={() => setType('failure')} chevron={false} />
          <Divider />
          <ListItem
            icon="trash"
            danger
            title={t('Delete set')}
            chevron={false}
            onPress={() => {
              if (setMenuFor) store.removeSet(ex.id, setMenuFor);
              setSetMenuFor(null);
            }}
          />
        </Sheet>

        <Sheet visible={restPicker} onClose={() => setRestPicker(false)} title={t('Rest timer')} subtitle={`${ex.name} · ${t('saved as this exercise’s default')}`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {REST_OPTIONS.map((s) => (
              <Button
                key={s}
                title={s ? formatDuration(s) : t('Off')}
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
        <Sheet visible={altsOpen} onClose={() => setAltsOpen(false)} title={t('Alternatives')} subtitle={ex.baseId && ex.baseId !== ex.exerciseId ? t('For {name}', { name: ex.stash?.[ex.baseId]?.name ?? ex.name }) : ex.name}>
          <ExerciseAlternatives exerciseId={ex.baseId ?? ex.exerciseId} />
        </Sheet>
      </Card>
    </ExerciseSwitcher>
  );
}
