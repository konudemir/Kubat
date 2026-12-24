import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Button, Input, Screen, Text } from '@/components';
import { saveTemplate, templateRowToDraft, type TemplateDraftExercise } from '@/features/workouts/api/mutations';
import { useTemplateExercises, useTemplates } from '@/features/workouts/api/queries';
import { useExercisePicker } from '@/features/workouts/state/picker';
import { TemplateExerciseEditor } from '@/features/workouts/components/TemplateExerciseEditor';
import { useExerciseLibrary } from '@/features/workouts/exercises';
import { linkedWithNext, linkWithNextAt, supersetAt, unlinkAt } from '@/features/workouts/logic/superset';
import { defaultTemplateSets } from '@/features/workouts/logic/tracking';
import { newId } from '@/lib/id';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

/** Create / edit a workout template. */
export default function TemplateEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const units = useSettings((s) => s.units);
  const { byId } = useExerciseLibrary();
  const trackingOf = (id: string) => byId.get(id)?.tracking ?? 'weight_reps';
  const templates = useTemplates();
  const rows = useTemplateExercises();
  const tpl = templates.data?.find((tv) => tv.id === id);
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
      setExercises((list) => [...list, { key: newId(), exerciseId: e.id, name: e.name, restSeconds: null, notes: '', supersetId: null, sets: defaultTemplateSets(e.tracking) }]),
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
    if (!name.trim()) return toast.error(t('Name the template'));
    saveTemplate({ ...(tpl ?? {}), name }, exercises, rows.data ?? [], templates.data?.length ?? 0);
    toast.success(t('Template saved'));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: isNew ? t('New template') : t('Edit template'), headerRight: () => <Button title={t('Save')} small onPress={submit} /> }} />
      <Screen>
        {!loaded ? (
          <Text color="textSecondary">{t('Loading…')}</Text>
        ) : (
          <>
            <Input label={t('Template name')} value={name} onChangeText={setName} placeholder={t('e.g. Push day')} />
            {exercises.map((e, i) => (
              <TemplateExerciseEditor
                key={e.key}
                ex={e}
                tracking={trackingOf(e.exerciseId)}
                units={units}
                superset={supersetAt(exercises, i)}
                canLinkNext={i < exercises.length - 1}
                linkedWithNext={linkedWithNext(exercises, i)}
                onChange={(fn) => update(e.key, fn)}
                onMove={(dir) => move(e.key, dir)}
                onRemove={() => setExercises((l) => unlinkAt(l, l.findIndex((x) => x.key === e.key)).filter((x) => x.key !== e.key))}
                onToggleLink={() => setExercises((l) => (linkedWithNext(l, i) ? unlinkAt(l, i + 1) : linkWithNextAt(l, i)))}
              />
            ))}
            <Button title={t('Add exercise')} icon="plus" variant="secondary" large onPress={add} />
            <Button title={t('Save template')} icon="check" large onPress={submit} />
          </>
        )}
      </Screen>
    </>
  );
}
