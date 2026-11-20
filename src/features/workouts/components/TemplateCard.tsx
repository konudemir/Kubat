import { router } from 'expo-router';
import { useState } from 'react';

import { Card, Divider, ListItem, Sheet, Text } from '@/components';
import { confirm } from '@/lib/confirm';
import type { TemplateExerciseRow, TemplateRow } from '@/lib/db-types';
import { formatShortDate } from '@/lib/dates';
import { spacing } from '@/theme';
import { deleteTemplate, duplicateTemplate } from '../api/mutations';

export function TemplateCard({
  template,
  rows,
  onStart,
  nextPosition,
}: {
  template: TemplateRow;
  rows: TemplateExerciseRow[];
  onStart: () => void;
  nextPosition: number;
}) {
  const [menu, setMenu] = useState(false);
  const mine = rows.filter((r) => r.template_id === template.id);
  return (
    <Card onPress={() => setMenu(true)} style={{ gap: spacing.xs }}>
      <Text weight="bold" size="lg">
        {template.name}
      </Text>
      <Text size="sm" color="textSecondary" numberOfLines={2}>
        {mine.length ? mine.map((r) => `${Array.isArray(r.sets) ? r.sets.length : 0}× ${r.exercise_name}`).join(', ') : 'No exercises yet'}
      </Text>
      {template.last_used_at ? (
        <Text size="xs" color="textMuted">
          Last used {formatShortDate(template.last_used_at)}
        </Text>
      ) : null}
      <Sheet visible={menu} onClose={() => setMenu(false)} title={template.name}>
        <ListItem icon="play" title="Start workout" onPress={() => (setMenu(false), onStart())} />
        <ListItem icon="create-outline" title="Edit template" onPress={() => (setMenu(false), router.push({ pathname: '/workout/template/[id]', params: { id: template.id } }))} />
        <ListItem icon="copy-outline" title="Duplicate" onPress={() => (setMenu(false), duplicateTemplate(template, rows, nextPosition))} />
        <Divider />
        <ListItem
          icon="trash-outline"
          danger
          title="Delete template"
          onPress={async () => {
            setMenu(false);
            if (await confirm('Delete template?', template.name)) deleteTemplate(template, rows);
          }}
        />
      </Sheet>
    </Card>
  );
}
