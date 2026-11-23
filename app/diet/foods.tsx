import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, EmptyState, Icon, Input, ListItem, Row, Screen, Sheet, SkeletonList } from '@/components';
import { deleteFood, saveFood } from '@/features/diet/api/mutations';
import { useFoods } from '@/features/diet/api/queries';
import { confirm } from '@/lib/confirm';
import type { FoodRow } from '@/lib/db-types';
import { toast } from '@/lib/toast';
import { parseDecimal } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { t } from '@/lib/i18n';

type Form = { id?: string; name: string; serving: string; calories: string; protein_g: string; carbs_g: string; fat_g: string; fiber_g: string; sugar_g: string; is_favorite: boolean; row?: FoodRow };
const empty: Form = { name: '', serving: '1 serving', calories: '', protein_g: '', carbs_g: '', fat_g: '', fiber_g: '', sugar_g: '', is_favorite: false };

export default function Foods() {
  const foods = useFoods();
  const [form, setForm] = useState<Form | null>(null);
  const [search, setSearch] = useState('');
  const list = (foods.data ?? []).filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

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
      <Stack.Screen options={{ title: t('My foods') }} />
      <Screen onRefresh={() => foods.refetch()} refreshing={foods.isRefetching}>
        <Button title={t('Add food')} icon="plus" onPress={() => setForm({ ...empty, serving: t('1 serving') })} />
        <Input placeholder={t('Search foods')} value={search} onChangeText={setSearch} />
        {foods.isLoading ? (
          <SkeletonList />
        ) : !list.length ? (
          <EmptyState icon="apple" title={t('No foods')} message={t('Add single foods with macros per serving for one-tap logging.')} />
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
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? t('Edit food') : t('New food')}>
        {form ? (
          <>
            <Input label={t('Name')} value={form.name} onChangeText={(tv) => set({ name: tv })} />
            <Input label={t('Serving')} value={form.serving} onChangeText={(tv) => set({ serving: tv })} placeholder={t('e.g. 100 g, 1 scoop')} />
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
                title={t('Delete food')}
                variant="danger"
                onPress={async () => {
                  if (form.id && (await confirm(t('Delete food?'), form.name, t('Delete')))) {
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
