import { View } from 'react-native';

import { Card, IconButton, Text } from '@/components';
import type { TemplateExerciseRow, TemplateRow } from '@/lib/db-types';
import { control, icon, spacing, useTheme } from '@/theme';
import { templateSummary } from '../logic/templateSummary';

/**
 * A routine in "Your Workouts": thin workout-colored edge, bold name,
 * "6 exercises · ~50 min · last done 3 days ago", exercises preview, and
 * small muted Edit / Archive / Delete buttons. Tap opens the workout page.
 * Archived cards show Restore / Delete instead.
 */
export function TemplateCard({
  template,
  rows,
  lastDone,
  defaultRestSeconds,
  onOpen,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
  enterIndex,
}: {
  template: TemplateRow;
  /** this template's exercises */
  rows: TemplateExerciseRow[];
  lastDone: string | null;
  defaultRestSeconds: number;
  onOpen: () => void;
  onEdit?: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
  onDelete: () => void;
  enterIndex?: number;
}) {
  const { c } = useTheme();
  const archived = !!template.archived_at;
  const small = { width: control.sm + spacing.xs, height: control.sm + spacing.xs };
  return (
    <Card onPress={onOpen} enterIndex={enterIndex} style={{ paddingLeft: spacing.lg + spacing.xs, gap: spacing.xs }}>
      {archived ? null : <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.workouts }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text weight="bold" numberOfLines={1} color={archived ? 'textSecondary' : 'text'} style={{ flex: 1 }}>
          {template.name}
        </Text>
        <View style={{ flexDirection: 'row', marginRight: -spacing.sm, marginVertical: -spacing.xs }}>
          {archived ? (
            <IconButton icon="archive-restore" size={icon.sm} color="textMuted" label={`Restore ${template.name}`} onPress={onRestore} style={small} />
          ) : (
            <>
              <IconButton icon="pencil" size={icon.sm} color="textMuted" label={`Edit ${template.name}`} onPress={onEdit} style={small} />
              <IconButton icon="archive" size={icon.sm} color="textMuted" label={`Archive ${template.name}`} onPress={onArchive} style={small} />
            </>
          )}
          <IconButton icon="trash" size={icon.sm} color="textMuted" label={`Delete ${template.name}`} onPress={onDelete} style={small} />
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <Text size="sm" color="textSecondary" numberOfLines={2}>
          {templateSummary(rows, defaultRestSeconds, lastDone)}
        </Text>
        {rows.length ? (
          <Text size="xs" color="textMuted" numberOfLines={1}>
            {rows.map((r) => r.exercise_name).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
