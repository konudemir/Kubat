import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, IconButton, Input, NumberCell, Row, Screen, Text } from '@/components';
import { saveTemplate, templateRowToDraft, type TemplateDraftExercise } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates } from '@/features/workouts/api/queries';
import { useExercisePicker } from '@/features/workouts/state/picker';
import { newId } from '@/lib/id';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';

/** Create / edit a workout template. */
export default function TemplateEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const unit = useSettings((s) => s.units.weight);
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const tpl = templates.data?.find((t) => t.id === id);
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<TemplateDraftExercise[]>([]);
  const [loaded, setLoaded] = useState(isNew);

  useEffect(() => {
    if (loaded || !tpl || rows.isLoading) return;
    setName(tpl.name);
    setExercises((rows.data ?? []).filter((r) => r.template_id === tpl.id).map(templateRowToDraft));
    setLoaded(true);
  }, [loaded, tpl, rows.isLoading, rows.data]);

  const add = () => {
    useExercisePicker.getState().setPicker((e) =>
      setExercises((list) => [...list, { key: newId(), exerciseId: e.id, name: e.name, restSeconds: null, notes: '', sets: [{ reps: 8, weight_kg: null }, { reps: 8, weight_kg: null }, { reps: 8, weight_kg: null }] }]),
    );
    router.push({ pathname: '/exercises', params: { pick: '1' } });
  };

  const update = (key: string, fn: (e: TemplateDraftExercise) => TemplateDraftExercise) => setExercises((l) => l.map((e) => (e.key === key ? fn(e) : e)));
  const move = (key: string, dir: -1 | 1) =>
    setExercises((l) => {
      const i = l.findIndex((e) => e.key === key);
      const j = i + dir;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const submit = () => {
    if (!name.trim()) return toast.error('Name the template');
    saveTemplate({ ...(tpl ?? {}), name }, exercises, rows.data ?? [], templates.data?.length ?? 0);
    toast.success('Template saved');
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: isNew ? 'New template' : 'Edit template', headerRight: () => <Button title="Save" small onPress={submit} /> }} />
      <Screen>
        {!loaded ? (
          <Text color="textSecondary">Loading…</Text>
        ) : (
          <>
            <Input label="Template name" value={name} onChangeText={setName} placeholder="e.g. Push day" />
            {exercises.map((e) => (
              <Card key={e.key} style={{ gap: spacing.sm }}>
                <Row>
                  <Text weight="bold" style={{ flex: 1 }}>
                    {e.name}
                  </Text>
                  <IconButton icon="arrow-up" size={18} onPress={() => move(e.key, -1)} />
                  <IconButton icon="arrow-down" size={18} onPress={() => move(e.key, 1)} />
                  <IconButton icon="trash-outline" color="danger" size={18} onPress={() => setExercises((l) => l.filter((x) => x.key !== e.key))} />
                </Row>
                {e.sets.map((s, i) => (
                  <Row key={i}>
                    <Text style={{ width: 28 }} color="textSecondary">
                      {i + 1}
                    </Text>
                    <NumberCell
                      value={s.weight_kg === null ? '' : trimNumber(weightToDisplay(s.weight_kg, unit), 2)}
                      placeholder={unit}
                      width={80}
                      onChangeText={(t) => {
                        const n = parseDecimal(t);
                        update(e.key, (x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, weight_kg: n === null ? null : weightFromDisplay(n, unit) } : y)) }));
                      }}
                    />
                    <Text color="textSecondary">×</Text>
                    <NumberCell
                      value={s.reps === null ? '' : String(s.reps)}
                      placeholder="reps"
                      decimal={false}
                      onChangeText={(t) => {
                        const n = parseInt(t, 10);
                        update(e.key, (x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, reps: Number.isFinite(n) ? n : null } : y)) }));
                      }}
                    />
                    <View style={{ flex: 1 }} />
                    <IconButton icon="remove-circle-outline" size={20} color="textSecondary" onPress={() => update(e.key, (x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }))} />
                  </Row>
                ))}
                <Button title="Add set" icon="add" variant="secondary" small onPress={() => update(e.key, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { reps: 8, weight_kg: null }) }] }))} />
              </Card>
            ))}
            <Button title="Add exercise" icon="add" variant="secondary" large onPress={add} />
            <Button title="Save template" icon="checkmark" large onPress={submit} />
          </>
        )}
      </Screen>
    </>
  );
}
