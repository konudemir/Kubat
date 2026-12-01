import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, Input, ListItem, Row, Screen, Sheet, SkeletonList, Text } from '@/components';
import { matchesIngredient } from '@/features/diet/logic/ingredients';
import { deleteFood, saveFood } from '@/features/diet/api/mutations';
import { useFoods } from '@/features/diet/api/queries';
import { confirm } from '@/lib/confirm';
import type { FoodRow } from '@/lib/db-types';
import { toast } from '@/lib/toast';
import { parseDecimal } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t } from '@/lib/i18n';

type Form = { id?: string; name: string; serving: string; calories: string; protein_g: string; carbs_g: string; fat_g: string; fiber_g: string; sugar_g: string; is_favorite: boolean; row?: FoodRow };
const empty: Form = { name: '', serving: '', calories: '', protein_g: '', carbs_g: '', fat_g: '', fiber_g: '', sugar_g: '', is_favorite: false };

export default function Foods() {
  const foods = useFoods();
  const [form, setForm] = useState<Form | null>(null);
  const [search, setSearch] = useState('');
  const list = (foods.data ?? []).filter((f) => matchesIngredient(f.name, search));

  const submit = () => {
    if (!form) return;
    if (!form.name.trim()) return toast.error(t('Name is required'));
    const n = (s: string) => parseDecimal(s) ?? 0;
    const opt = (s: string) => (s.trim() ? n(s) : null);
    saveFood({
      ...(form.row ?? {}),
      id: form.id,
      name: form.name,
      serving: form.serving,
      calories: n(form.calories),
      protein_g: n(form.protein_g),
      carbs_g: n(form.carbs_g),
      fat_g: n(form.fat_g),
      fiber_g: opt(form.fiber_g),
      sugar_g: opt(form.sugar_g),
      is_favorite: form.is_favorite,
    });
    setForm(null);
  };

  const edit = (f: FoodRow) =>
    setForm({
      id: f.id,
      row: f,
      name: f.name,
      serving: f.serving,
      calories: String(f.calories),
      protein_g: String(f.protein_g),
      carbs_g: String(f.carbs_g),
      fat_g: String(f.fat_g),
      fiber_g: f.fiber_g === null ? '' : String(f.fiber_g),
      sugar_g: f.sugar_g === null ? '' : String(f.sugar_g),
      is_favorite: f.is_favorite,
    });

  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <>
      <Stack.Screen options={{ title: t('My ingredients') }} />
      <Screen onRefresh={() => foods.refetch()} refreshing={foods.isRefetching}>
        <Text size="sm" color="textSecondary">
          {t('Brand products and foods you eat often, with their exact values. They’re included in the AI prompt (used only when you mention them) and you can add them to any meal.')}
        </Text>
        <Button title={t('Add ingredient')} icon="plus" onPress={() => setForm({ ...empty, serving: '100 g' })} />
        <Input placeholder={t('Search ingredients')} value={search} onChangeText={setSearch} />
        {foods.isLoading ? (
          <SkeletonList />
        ) : !list.length ? (
          <EmptyState icon="apple" title={t('No saved ingredients yet')} message={t('Tick “Save ingredient” on any item when you log a meal, or add one here.')} />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {list.map((f) => (
              <ListItem
                key={f.id}
                title={f.name}
                subtitle={`${f.serving} · ${Math.round(f.calories)} kcal · ${t('P')} ${f.protein_g} · ${t('C')} ${f.carbs_g} · ${t('F')} ${f.fat_g}`}
                right={f.is_favorite ? <Icon name="star" size={icon.sm} tone="textSecondary" /> : undefined}
                onPress={() => edit(f)}
              />
            ))}
          </Card>
        )}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? t('Edit ingredient') : t('New ingredient')}>
        {form ? (
          <>
            <Input label={t('Name')} value={form.name} onChangeText={(tv) => set({ name: tv })} />
            <Input label={t('Amount')} value={form.serving} onChangeText={(tv) => set({ serving: tv })} placeholder={t('e.g. 1 slice (20 g), 100 g, 1 tbsp')} />
            <Text size="xs" color="textSecondary">
              {t('The numbers below are for this amount. In a meal you can change the amount and they follow.')}
            </Text>
            <Row>
              <View style={{ flex: 1 }}>
                <Input label={t('kcal')} value={form.calories} onChangeText={(tv) => set({ calories: tv })} keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Input label={t('Protein g')} value={form.protein_g} onChangeText={(tv) => set({ protein_g: tv })} keyboardType="decimal-pad" />
              </View>
            </Row>
            <Row>
              <View style={{ flex: 1 }}>
                <Input label={t('Carbs g')} value={form.carbs_g} onChangeText={(tv) => set({ carbs_g: tv })} keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Input label={t('Fat g')} value={form.fat_g} onChangeText={(tv) => set({ fat_g: tv })} keyboardType="decimal-pad" />
              </View>
            </Row>
            <Row>
              <View style={{ flex: 1 }}>
                <Input label={t('Fiber g')} value={form.fiber_g} onChangeText={(tv) => set({ fiber_g: tv })} keyboardType="decimal-pad" placeholder={t('optional')} />
              </View>
              <View style={{ flex: 1 }}>
                <Input label={t('Sugar g')} value={form.sugar_g} onChangeText={(tv) => set({ sugar_g: tv })} keyboardType="decimal-pad" placeholder={t('optional')} />
              </View>
            </Row>
            <Button title={form.is_favorite ? t('Remove from favorites') : t('Add to favorites')} icon="star" variant="ghost" onPress={() => set({ is_favorite: !form.is_favorite })} />
            <Button title={t('Save')} icon="check" large onPress={submit} />
            {form.id ? (
              <Button
                title={t('Delete ingredient')}
                variant="danger"
                onPress={async () => {
                  if (form.id && (await confirm(t('Delete ingredient?'), form.name, t('Delete')))) {
                    deleteFood(form.id);
                    setForm(null);
                  }
                }}
              />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </>
  );
}
