import { useState } from 'react';
import { View } from 'react-native';

import { Icon, Text } from '@/components';
import { t, tp } from '@/lib/i18n';
import { icon, motion, spacing } from '@/theme';
import type { TemplateDraftExercise } from '../api/mutations';
import { AlternativesList } from './AlternativesEditor';
import { Pressable } from '@/components/Pressable';

/** Template editor: alternatives for this slot (swipe to them in the workout). Collapsed until opened or used. */
export function TemplateAlternatives({ ex, onChange }: { ex: TemplateDraftExercise; onChange: (fn: (e: TemplateDraftExercise) => TemplateDraftExercise) => void }) {
  const ids = ex.alternatives ?? [];
  const [open, setOpen] = useState(ids.length > 0);
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <Icon name="swap" size={icon.sm} tone={ids.length ? 'workouts' : 'textSecondary'} />
        <Text size="sm" weight="medium" color={ids.length ? 'workouts' : 'textSecondary'}>
          {ids.length ? tp(ids.length, '{n} alternative', '{n} alternatives') : t('Add alternatives')}
        </Text>
      </Pressable>
      {open ? (
        <AlternativesList
          exerciseId={ex.exerciseId}
          ids={ids}
          onChange={(next) => onChange((x) => ({ ...x, alternatives: next }))}
          hint={t('In the workout, swipe this exercise sideways to switch. The exercise\'s own alternatives are added too.')}
        />
      ) : null}
    </View>
  );
}
