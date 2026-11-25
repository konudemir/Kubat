import { View } from 'react-native';

import { Button, Sheet } from '@/components';
import { t } from '@/lib/i18n';
import { spacing } from '@/theme';
import type { TemplateUpdateMode } from '../logic/templateUpdate';

/** After Finish: keep the template, update only its weights/reps, or make it match this workout. */
export function TemplateUpdateSheet({ name, visible, onAnswer }: { name: string; visible: boolean; onAnswer: (m: TemplateUpdateMode) => void }) {
  return (
    <Sheet
      visible={visible}
      onClose={() => onAnswer('keep')}
      title={t('Update “{name}”?', { name })}
      subtitle={t('This workout was different from the template. What should the template remember?')}
      hideClose>
      <View style={{ gap: spacing.sm }}>
        <Button title={t('Update weights and reps')} large onPress={() => onAnswer('values')} />
        <Button title={t('Replace with this workout')} variant="secondary" large onPress={() => onAnswer('all')} />
        <Button title={t('Keep the template as it is')} variant="ghost" large onPress={() => onAnswer('keep')} />
      </View>
    </Sheet>
  );
}
