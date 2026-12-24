import { useState } from 'react';
import { View } from 'react-native';

import { Button, EmptyState, Icon, Input, Rows, Sheet, Text } from '@/components';
import type { FoodRow } from '@/lib/db-types';
import { t } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';
import { control, icon, motion, spacing } from '@/theme';
import { useFoods } from '../api/queries';
import { matchesIngredient } from '../logic/ingredients';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';
import { cmp } from '@/lib/order';

/** Pick one of My ingredients to add to the meal (search, favorites and recently used first). */
export function IngredientPickerSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (food: FoodRow) => void }) {
  const foods = useFoods();
  const [q, setQ] = useState('');
  const list = (foods.data ?? [])
    .filter((f) => matchesIngredient(f.name, q))
    .sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite) || cmp(b.last_used_at ?? '', a.last_used_at ?? '') || a.name.localeCompare(b.name))
    .slice(0, 50);
  const empty = !(foods.data ?? []).length;
  return (
    <Sheet visible={visible} onClose={onClose} title={t('My ingredients')} subtitle={t('Tap one to add it. Change the amount after.')}>
      {empty ? (
        <EmptyState
          compact
          icon="apple"
          title={t('No saved ingredients yet')}
          message={t('Tick “Save ingredient” on any item when you log a meal, or add them in My ingredients.')}
          action={t('Open My ingredients')}
          onAction={() => (onClose(), router.push('/diet/foods'))}
        />
      ) : (
        <>
          <Input value={q} onChangeText={setQ} placeholder={t('Search ingredients')} autoCorrect={false} />
          {list.length ? (
            <Rows>
              {list.map((f) => (
                <Pressable
                  key={f.id}
                  onPress={() => (onPick(f), setQ(''))}
                  accessibilityRole="button"
                  accessibilityLabel={t('Add {name}', { name: f.name })}
                  style={({ pressed }) => ({ minHeight: control.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, opacity: pressed ? motion.pressedOpacity : 1 })}>
                  <View style={{ flex: 1 }}>
                    <Text weight="medium" numberOfLines={2}>
                      {f.name}
                    </Text>
                    <Text size="xs" color="textSecondary" numberOfLines={1}>
                      {`${f.serving} · ${groupNumber(Number(f.calories))} kcal`}
                    </Text>
                  </View>
                  {f.is_favorite ? <Icon name="star" size={icon.sm} tone="textMuted" /> : null}
                  <Icon name="plus" size={icon.md} tone="accent" />
                </Pressable>
              ))}
            </Rows>
          ) : (
            <Text color="textSecondary">{t('No matches for “{q}”', { q: q.trim() })}</Text>
          )}
          <Button title={t('Manage My ingredients')} variant="ghost" onPress={() => (onClose(), router.push('/diet/foods'))} />
        </>
      )}
    </Sheet>
  );
}
