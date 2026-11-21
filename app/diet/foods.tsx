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

type Form = { id?: string; name: string; serving: string; calories: string; protein_g: string; carbs_g: string; fat_g: string; fiber_g: string; sugar_g: string; is_favorite: boolean; row?: FoodRow };
const empty: Form = { name: '', serving: '1 serving', calories: '', protein_g: '', carbs_g: '', fat_g: '', fiber_g: '', sugar_g: '', is_favorite: false };

export default function Foods() {
  const foods = useFoods();
  const [form, setForm] = useState<Form | null>(null);
  const [search, setSearch] = useState('');
  const list = (foods.data ?? []).filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

  const submit = () => {
    if (!form) return;
    if (!form.name.trim()) return toast.error('Name is required');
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
      <Stack.Screen options={{ title: 'My foods' }} />
      <Screen onRefresh={() => foods.refetch()} refreshing={foods.isRefetching}>
        <Button title="Add food" icon="plus" onPress={() => setForm({ ...empty })} />
        <Input placeholder="Search foods" value={search} onChangeText={setSearch} />
        {foods.isLoading ? (
          <SkeletonList />
        ) : !list.length ? (
          <EmptyState icon="apple" title="No foods" message="Add single foods with macros per serving for one-tap logging." />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {list.map((f) => (
              <ListItem
                key={f.id}
                title={f.name}
                subtitle={`${f.serving} · ${Math.round(f.calories)} kcal · P ${f.protein_g} · C ${f.carbs_g} · F ${f.fat_g}`}
                right={f.is_favorite ? <Icon name="star" size={icon.sm} tone="textSecondary" /> : undefined}
                onPress={() => edit(f)}
              />
            ))}
          </Card>
        )}
      </Screen>
      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit food' : 'New food'}>
        {form ? (
          <>
            <Input label="Name" value={form.name} onChangeText={(t) => set({ name: t })} />
            <Input label="Serving" value={form.serving} onChangeText={(t) => set({ serving: t })} placeholder="e.g. 100 g, 1 scoop" />
            <Row>
              <View style={{ flex: 1 }}>
                <Input label="kcal" value={form.calories} onChangeText={(t) => set({ calories: t })} keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Input label="Protein g" value={form.protein_g} onChangeText={(t) => set({ protein_g: t })} keyboardType="decimal-pad" />
              </View>
            </Row>
            <Row>
              <View style={{ flex: 1 }}>
                <Input label="Carbs g" value={form.carbs_g} onChangeText={(t) => set({ carbs_g: t })} keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Input label="Fat g" value={form.fat_g} onChangeText={(t) => set({ fat_g: t })} keyboardType="decimal-pad" />
              </View>
            </Row>
            <Row>
              <View style={{ flex: 1 }}>
                <Input label="Fiber g" value={form.fiber_g} onChangeText={(t) => set({ fiber_g: t })} keyboardType="decimal-pad" placeholder="optional" />
              </View>
              <View style={{ flex: 1 }}>
                <Input label="Sugar g" value={form.sugar_g} onChangeText={(t) => set({ sugar_g: t })} keyboardType="decimal-pad" placeholder="optional" />
              </View>
            </Row>
            <Button title={form.is_favorite ? 'Remove from favorites' : 'Add to favorites'} icon="star" variant="ghost" onPress={() => set({ is_favorite: !form.is_favorite })} />
            <Button title="Save" icon="check" large onPress={submit} />
            {form.id ? (
              <Button
                title="Delete food"
                variant="danger"
                onPress={async () => {
                  if (form.id && (await confirm('Delete food?', form.name))) {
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
