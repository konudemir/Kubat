import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Divider, ListItem, Sheet, Text } from '@/components';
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
  enterIndex,
}: {
  template: TemplateRow;
  rows: TemplateExerciseRow[];
  onStart: () => void;
  nextPosition: number;
  enterIndex?: number;
}) {
  const [menu, setMenu] = useState(false);
  const mine = rows.filter((r) => r.template_id === template.id);
  return (
    <Card onPress={() => setMenu(true)} enterIndex={enterIndex}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text weight="semibold" numberOfLines={1}>
            {template.name}
          </Text>
          <Text size="sm" color="textSecondary" numberOfLines={2}>
            {mine.length ? mine.map((r) => `${Array.isArray(r.sets) ? r.sets.length : 0} × ${r.exercise_name}`).join(' · ') : 'No exercises yet'}
          </Text>
          {template.last_used_at ? (
            <Text size="xs" color="textMuted">
              Last used {formatShortDate(template.last_used_at)}
            </Text>
          ) : null}
        </View>
        <Button title="Start" variant="secondary" small onPress={onStart} />
      </View>
      <Sheet visible={menu} onClose={() => setMenu(false)} title={template.name}>
        <ListItem icon="play" title="Start workout" onPress={() => (setMenu(false), onStart())} />
        <ListItem icon="pencil" title="Edit template" onPress={() => (setMenu(false), router.push({ pathname: '/workout/template/[id]', params: { id: template.id } }))} />
        <ListItem icon="copy" title="Duplicate" onPress={() => (setMenu(false), duplicateTemplate(template, rows, nextPosition))} />
        <Divider />
        <ListItem
          icon="trash"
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
