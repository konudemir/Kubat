import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Icon, Input, Label, ListItem, Screen } from '@/components';
import { saveCustomExercise } from '@/features/workouts/api/mutations';
import { EQUIPMENT, MUSCLES, titleCase } from '@/features/workouts/exercises';
import { TRACKINGS } from '@/features/workouts/logic/tracking';
import type { Tracking } from '@/features/workouts/types';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';

/** Create a custom exercise (no images). */
export default function NewExercise() {
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('barbell');
  const [muscles, setMuscles] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [tracking, setTracking] = useState<Tracking>('weight_reps');

  const submit = () => {
    if (!name.trim()) return toast.error('Name is required');
    saveCustomExercise({
      name,
      equipment,
      primaryMuscles: muscles,
      secondaryMuscles: [],
      instructions: instructions.split('\n').map((s) => s.trim()).filter(Boolean),
      tracking,
    });
    toast.success('Exercise created');
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'New exercise' }} />
      <Screen>
        <Input label="Name" value={name} onChangeText={setName} placeholder="e.g. Machine chest press" />
        <Label>How sets are logged</Label>
        <View style={{ gap: spacing.xs }}>
          {TRACKINGS.map((t) => (
            <ListItem key={t.value} title={t.label} subtitle={t.hint} chevron={false} right={tracking === t.value ? <Icon name="check" tone="text" /> : undefined} onPress={() => setTracking(t.value)} />
          ))}
        </View>
        <Label>Equipment</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {EQUIPMENT.map((e) => (
            <Chip key={e} label={titleCase(e)} selected={equipment === e} onPress={() => setEquipment(e)} />
          ))}
        </View>
        <Label>Muscles</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {MUSCLES.map((m) => (
            <Chip key={m} label={titleCase(m)} selected={muscles.includes(m)} onPress={() => setMuscles((l) => (l.includes(m) ? l.filter((x) => x !== m) : [...l, m]))} />
          ))}
        </View>
        <Input label="Instructions (one per line)" value={instructions} onChangeText={setInstructions} multiline style={{ minHeight: 90, textAlignVertical: 'top' }} />
        <Button title="Create exercise" icon="check" large onPress={submit} />
      </Screen>
    </>
  );
}
