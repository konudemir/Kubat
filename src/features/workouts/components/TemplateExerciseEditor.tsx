import { View } from 'react-native';

import { Button, Card, Icon, IconButton, NumberCell, Text } from '@/components';
import { parseDecimal, trimNumber, weightFromDisplay, weightToDisplay, type DistanceUnit, type WeightUnit } from '@/lib/units';
import { icon, motion, spacing, useTheme } from '@/theme';
import type { TemplateDraftExercise } from '../api/mutations';
import { columnsFor, distanceFromText, distanceText, durationEditText, formatClock, parseDuration, SET_TYPE_NAME, setTypeTag, timeInputUnit } from '../logic/tracking';
import type { SetType, TemplateSet, Tracking } from '../types';
import { t } from '@/lib/i18n';
import { useExerciseUnit } from '../useExerciseUnit';
import { WeightUnitRow } from './WeightUnitRow';
import { TemplateAlternatives } from './TemplateAlternatives';
import { Pressable } from '@/components/Pressable';

const NEXT_TYPE: Record<SetType, SetType> = { normal: 'warmup', warmup: 'drop', drop: 'failure', failure: 'normal' };

/**
 * One exercise in the template editor: target sets with the columns of its
 * tracking type. Tap a set number to cycle Normal → Warm-up → Drop → Failure.
 */
export function TemplateExerciseEditor({
  ex,
  tracking,
  units: appUnits,
  superset,
  canLinkNext,
  linkedWithNext,
  onChange,
  onMove,
  onRemove,
  onToggleLink,
}: {
  ex: TemplateDraftExercise;
  tracking: Tracking;
  units: { weight: WeightUnit; distance: DistanceUnit };
  superset: { label: string } | null;
  canLinkNext: boolean;
  linkedWithNext: boolean;
  onChange: (fn: (e: TemplateDraftExercise) => TemplateDraftExercise) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onToggleLink: () => void;
}) {
  const { c } = useTheme();
  const units = { weight: useExerciseUnit(ex.exerciseId), distance: appUnits.distance };
  const cols = columnsFor(tracking);
  const plain = timeInputUnit(tracking);
  const setAt = (i: number, patch: Partial<TemplateSet>) => onChange((x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, ...patch } : y)) }));
  let working = 0;
  return (
    <Card style={{ gap: spacing.sm }}>
      {superset ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.workouts }} /> : null}
      {superset ? (
        <Text size="xs" weight="semibold" color="workouts">
          {t('Superset {letter}', { letter: superset.label })}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Text weight="bold" style={{ flex: 1 }} numberOfLines={2}>
          {ex.name}
        </Text>
        <IconButton icon="arrow-up" size={icon.sm} label={t('Move up')} onPress={() => onMove(-1)} />
        <IconButton icon="arrow-down" size={icon.sm} label={t('Move down')} onPress={() => onMove(1)} />
        <IconButton icon="trash" color="danger" size={icon.sm} label={t('Remove exercise')} onPress={onRemove} />
      </View>
      {cols.left === 'weight' || cols.left === 'added' ? <WeightUnitRow exerciseId={ex.exerciseId} /> : null}
      {ex.sets.map((s, i) => {
        const type = s.type ?? 'normal';
        if (type !== 'warmup') working++;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Pressable
              onPress={() => setAt(i, { type: NEXT_TYPE[type] })}
              accessibilityRole="button"
              accessibilityLabel={t('Set {n}: {type}. Tap to change', { n: i + 1, type: t(SET_TYPE_NAME[type]) })}
              style={({ pressed }) => ({ width: spacing.xxl, alignItems: 'center', opacity: pressed ? motion.pressedOpacity : 1 })}>
              <Text weight="semibold" color={type === 'normal' ? 'textSecondary' : type === 'warmup' ? 'warning' : 'danger'}>
                {setTypeTag(type) || working}
              </Text>
            </Pressable>
            {cols.left === 'distance' ? (
              <NumberCell
                width={80}
                value={distanceText(s.distance_m, units.distance)}
                placeholder={units.distance}
                onChangeText={(tv) => {
                  const n = parseDecimal(tv);
                  setAt(i, { distance_m: n === null ? null : distanceFromText(n, units.distance) });
                }}
              />
            ) : cols.left ? (
              <NumberCell
                width={80}
                value={s.weight_kg === null || s.weight_kg === undefined ? '' : trimNumber(weightToDisplay(s.weight_kg, units.weight), 2)}
                placeholder={cols.left === 'added' ? `+${units.weight}` : units.weight}
                onChangeText={(tv) => {
                  const n = parseDecimal(tv);
                  setAt(i, { weight_kg: n === null ? null : weightFromDisplay(n, units.weight) });
                }}
              />
            ) : null}
            {cols.left ? <Text color="textSecondary">{cols.right === 'reps' ? '×' : '·'}</Text> : null}
            {cols.right === 'time' ? (
              <NumberCell
                width={80}
                value={durationEditText(s.duration_seconds, plain)}
                display={formatClock(s.duration_seconds)}
                placeholder={plain}
                onChangeText={(tv) => setAt(i, { duration_seconds: parseDuration(tv, plain) })}
              />
            ) : (
              <NumberCell
                value={s.reps === null ? '' : String(s.reps)}
                placeholder={t('reps')}
                decimal={false}
                onChangeText={(tv) => {
                  const n = parseInt(tv, 10);
                  setAt(i, { reps: Number.isFinite(n) ? n : null });
                }}
              />
            )}
            <View style={{ flex: 1 }} />
            <IconButton icon="minus-circle" size={icon.md} color="textSecondary" label={t('Remove set')} onPress={() => onChange((x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }))} />
          </View>
        );
      })}
      <Button
        title={t('Add set')}
        icon="plus"
        variant="secondary"
        small
        onPress={() => onChange((x) => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { reps: 8, weight_kg: null }), type: 'normal' }] }))}
      />
      <Text size="xs" color="textMuted">
        {t('Tap a set number for warm-up (W), drop set (D) or failure (F)')}
      </Text>
      <TemplateAlternatives ex={ex} onChange={onChange} />
      {canLinkNext ? (
        <Pressable
          onPress={onToggleLink}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
          <Icon name={linkedWithNext ? 'unlink' : 'link'} size={icon.sm} tone={linkedWithNext ? 'workouts' : 'textSecondary'} />
          <Text size="sm" weight="medium" color={linkedWithNext ? 'workouts' : 'textSecondary'}>
            {linkedWithNext ? t('Unlink from the next exercise') : t('Superset with the next exercise')}
          </Text>
        </Pressable>
      ) : null}
    </Card>
  );
}
