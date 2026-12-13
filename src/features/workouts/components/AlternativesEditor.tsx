import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Divider, IconButton, ListItem, Text } from '@/components';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';
import { exerciseDisplayName, useExerciseLibrary } from '../exercises';
import { withAlternative } from '../logic/alternatives';
import { useExercisePicker } from '../state/picker';
import { useRestPrefs } from '../state/restPrefs';

/** Open the exercise library in pick mode and add the picked exercise. */
export function pickAlternative(onPick: (id: string) => void) {
  useExercisePicker.getState().setPicker((e) => onPick(e.id));
  router.push({ pathname: '/exercises', params: { pick: '1' } });
}

/** List of alternative exercises with remove buttons + "Add alternative". */
export function AlternativesList({ exerciseId, ids, onChange, hint }: { exerciseId: string; ids: readonly string[]; onChange: (ids: string[]) => void; hint?: string }) {
  const { byId } = useExerciseLibrary();
  return (
    <View style={{ gap: spacing.xs }}>
      {ids.map((id, i) => (
        <View key={id}>
          {i > 0 ? <Divider inset /> : null}
          <ListItem
            icon="swap"
            title={byId.get(id)?.name ?? exerciseDisplayName(id, id)}
            chevron={false}
            right={<IconButton icon="x" label={t('Remove')} onPress={() => onChange(withAlternative(ids, exerciseId, id, false))} />}
          />
        </View>
      ))}
      {hint ? (
        <Text size="xs" color="textMuted">
          {hint}
        </Text>
      ) : null}
      <Button title={t('Add alternative')} icon="plus" variant="secondary" small onPress={() => pickAlternative((id) => onChange(withAlternative(ids, exerciseId, id, true)))} />
    </View>
  );
}

/** The exercise's own alternatives (synced with the profile), used in every workout. */
export function ExerciseAlternatives({ exerciseId }: { exerciseId: string }) {
  const ids = useRestPrefs((s) => s.altsByExercise[exerciseId]) ?? [];
  return (
    <AlternativesList
      exerciseId={exerciseId}
      ids={ids}
      onChange={(next) => useRestPrefs.getState().setAlternatives(exerciseId, next)}
      hint={ids.length ? t('In a workout, swipe this exercise sideways to switch to one of these.') : t('Busy machine? Add exercises you can do instead; in a workout, swipe sideways to switch.')}
    />
  );
}
