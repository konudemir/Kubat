import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Icon, Input, Label, ListItem, Screen } from '@/components';
import { saveCustomExercise } from '@/features/workouts/api/mutations';
import { equipmentLabel, EQUIPMENT, muscleLabel, MUSCLES } from '@/features/workouts/exercises';
import { TRACKINGS } from '@/features/workouts/logic/tracking';
import type { Tracking } from '@/features/workouts/types';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Create a custom exercise (no images). */
export default function NewExercise() {
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('barbell');
  const [muscles, setMuscles] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [tracking, setTracking] = useState<Tracking>('weight_reps');

  const submit = () => {
    if (!name.trim()) return toast.error(t('Name is required'));
    saveCustomExercise({
      name,
      equipment,
      primaryMuscles: muscles,
      secondaryMuscles: [],
      instructions: instructions.split('\n').map((s) => s.trim()).filter(Boolean),
      tracking,
    });
    toast.success(t('Exercise created'));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: t('New exercise') }} />
      <Screen>
        <Input label={t('Name')} value={name} onChangeText={setName} placeholder={t('e.g. Machine chest press')} />
        <Label>{t('How sets are logged')}</Label>
        <View style={{ gap: spacing.xs }}>
          {TRACKINGS.map((tv) => (
            <ListItem key={tv.value} title={tv.label} subtitle={tv.hint} chevron={false} right={tracking === tv.value ? <Icon name="check" tone="text" /> : undefined} onPress={() => setTracking(tv.value)} />
          ))}
        </View>
        <Label>{t('Equipment')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {EQUIPMENT.map((e) => (
            <Chip key={e} label={equipmentLabel(e)} selected={equipment === e} onPress={() => setEquipment(e)} />
          ))}
        </View>
        <Label>{t('Muscles')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {MUSCLES.map((m) => (
            <Chip key={m} label={muscleLabel(m)} selected={muscles.includes(m)} onPress={() => setMuscles((l) => (l.includes(m) ? l.filter((x) => x !== m) : [...l, m]))} />
          ))}
        </View>
        <Input label={t('Instructions (one per line)')} value={instructions} onChangeText={setInstructions} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} />
        <Button title={t('Create exercise')} icon="check" large onPress={submit} />
      </Screen>
    </>
  );
}
