import { useState } from 'react';
import { View } from 'react-native';

import { Button, ListItem, Segmented, Sheet, Text } from '@/components';
import { useCustomExercises } from '@/features/workouts/exercises';
import { confirm } from '@/lib/confirm';
import { haptic } from '@/lib/haptics';
import { t, tp } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { groupNumber, type DistanceUnit, type WeightUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { knownExercises, machineCheck, pickTextFile, restoreBackup, saveWorkoutImport } from './api';
import { parseBackup, type Backup } from './logic/backup';
import { parseWorkoutCsv, workoutImportRows, type ImportedWorkout, type ImportSource } from './logic/workouts';

type Picked = { kind: 'backup'; name: string; backup: Backup } | { kind: 'csv'; name: string; text: string; source: ImportSource; workouts: ImportedWorkout[] };

/** Profile → Your data → Import: restore a Kubat backup, or workouts from Strong / Hevy. */
export function ImportSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const settingsUnits = useSettings((s) => s.units);
  const custom = useCustomExercises();
  const [picked, setPicked] = useState<Picked | null>(null);
  const [unit, setUnit] = useState<WeightUnit>(settingsUnits.weight);
  // Strong only: machine numbers were typed as pounds even though Strong was set to kg.
  const [machineLb, setMachineLb] = useState(false);
  const csvUnits = (w: WeightUnit): { weight: WeightUnit; distance: DistanceUnit } => ({ weight: w, distance: w === 'lb' ? 'mi' : 'km' });

  const close = () => {
    setPicked(null);
    setMachineLb(false);
    onClose();
  };

  const pick = async () => {
    let file: { name: string; text: string } | null;
    try {
      file = await pickTextFile();
    } catch {
      return toast.error(t('Couldn’t open that file.'));
    }
    if (!file) return;
    const trimmed = file.text.trimStart();
    if (trimmed.startsWith('{')) {
      const b = parseBackup(file.text);
      if (b === 'newer-version') return toast.error(t('This backup is from a newer Kubat. Update the app first.'));
      if (typeof b === 'string') return toast.error(t('This isn’t a Kubat backup file.'));
      return setPicked({ kind: 'backup', name: file.name, backup: b });
    }
    const r = parseWorkoutCsv(file.text, csvUnits(unit));
    if (!r) return toast.error(t('Kubat reads Kubat backups (.json) and Strong or Hevy workout exports (.csv).'));
    if (!r.workouts.length) return toast.error(t('No workouts found in this file.'));
    setPicked({ kind: 'csv', name: file.name, text: file.text, source: r.source, workouts: r.workouts });
  };

  const run = async () => {
    if (!picked || !userId) return;
    if (picked.kind === 'backup') {
      if (!(await confirm(t('Restore this backup?'), t('Rows from the backup are added back. Entries that still exist are replaced by the backup’s version.'), t('Restore')))) return;
      restoreBackup(picked.backup);
      toast.success(tp(picked.backup.total, 'Restoring {n} entry', 'Restoring {n} entries', { n: groupNumber(picked.backup.total) }));
    } else {
      const parsed = parseWorkoutCsv(picked.text, csvUnits(unit), machineLb ? machineCheck(custom.data ?? []) : undefined) ?? { workouts: picked.workouts };
      const rows = workoutImportRows(parsed.workouts, userId, knownExercises(custom.data ?? []), new Date().toISOString());
      saveWorkoutImport(rows);
      toast.success(tp(rows.workouts.length, 'Imported {n} workout', 'Imported {n} workouts', { n: groupNumber(rows.workouts.length) }));
    }
    haptic.success();
    close();
  };

  const sets = picked?.kind === 'csv' ? picked.workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e.sets.length, 0), 0) : 0;
  return (
    <Sheet visible={visible} onClose={close} title={t('Import data')} subtitle={t('A Kubat backup, or workouts from Strong or Hevy')}>
      {!picked ? (
        <View style={{ gap: spacing.md }}>
          <ListItem icon="download" title={t('Kubat backup (.json)')} subtitle={t('The file from Export my data')} chevron={false} />
          <ListItem icon="dumbbell" title={t('Strong or Hevy (.csv)')} subtitle={t('In the app: Settings → Export data')} chevron={false} />
          <View style={{ gap: spacing.xs }}>
            <Text size="sm" color="textSecondary">
              {t('Weights in a Strong file are in (used when the file doesn’t say):')}
            </Text>
            <Segmented<WeightUnit> small value={unit} onChange={setUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} />
          </View>
          <Button title={t('Choose file')} icon="upload" large onPress={() => void pick()} />
          <Text size="xs" color="textMuted">
            {t('Importing the same file twice doesn’t create duplicates.')}
          </Text>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Text weight="semibold" numberOfLines={1}>
            {picked.name}
          </Text>
          <Text color="textSecondary">
            {picked.kind === 'backup'
              ? tp(picked.backup.total, '{n} entry to restore', '{n} entries to restore', { n: groupNumber(picked.backup.total) })
              : `${picked.source === 'hevy' ? 'Hevy' : 'Strong'} · ${tp(picked.workouts.length, '{n} workout', '{n} workouts', { n: groupNumber(picked.workouts.length) })} · ${tp(sets, '{n} set', '{n} sets', { n: groupNumber(sets) })}`}
          </Text>
          {picked.kind === 'csv' && picked.source === 'strong' ? (
            <View style={{ gap: spacing.xs }}>
              <Text size="sm" color="textSecondary">
                {t('Machine and cable numbers in this file are:')}
              </Text>
              <Segmented<'file' | 'lb'>
                small
                value={machineLb ? 'lb' : 'file'}
                onChange={(v) => setMachineLb(v === 'lb')}
                options={[
                  { value: 'file', label: t('Same unit as the file') },
                  { value: 'lb', label: t('Always pounds') },
                ]}
              />
              <Text size="xs" color="textMuted">
                {t('Pick pounds if you typed the number on the machine (lb) while Strong was set to kg.')}
              </Text>
            </View>
          ) : null}
          {picked.kind === 'csv' ? (
            <Text size="xs" color="textMuted">
              {t('Exercises Kubat knows are matched by name; others are added as your own exercises. Records (PRs) are not marked on imported sets.')}
            </Text>
          ) : (
            <Text size="xs" color="textMuted">
              {t('Your profile, goals and consents are not changed.')}
            </Text>
          )}
          <Button title={picked.kind === 'backup' ? t('Restore') : t('Import')} icon="upload" large onPress={() => void run()} />
          <Button title={t('Choose another file')} variant="secondary" onPress={() => setPicked(null)} />
        </View>
      )}
    </Sheet>
  );
}
