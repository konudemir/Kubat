import { router, Stack } from 'expo-router';

import { Button, Card, EmptyState, Icon, ListItem, Screen, SkeletonList } from '@/components';
import { useSavedMealItems, useSavedMeals } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { icon, spacing } from '@/theme';

export default function SavedMeals() {
  const meals = useSavedMeals();
  const items = useSavedMealItems();
  return (
    <>
      <Stack.Screen options={{ title: 'Saved meals' }} />
      <Screen onRefresh={() => (meals.refetch(), items.refetch())} refreshing={meals.isRefetching}>
        <Button title="Build a new meal" icon="plus" onPress={() => router.push('/diet/saved-meal/new')} />
        {meals.isLoading ? (
          <SkeletonList />
        ) : !meals.data?.length ? (
          <EmptyState icon="bookmark" title="No saved meals" message="Save a logged meal from its ⋮ menu, or build one here." />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {meals.data.map((m) => {
              const t = sumMacros((items.data ?? []).filter((i) => i.saved_meal_id === m.id));
              return (
                <ListItem
                  key={m.id}
                  title={m.name}
                  subtitle={`${Math.round(t.calories)} kcal · P ${Math.round(t.protein_g)} · C ${Math.round(t.carbs_g)} · F ${Math.round(t.fat_g)}`}
                  right={m.is_favorite ? <Icon name="star" size={icon.sm} tone="textSecondary" /> : undefined}
                  onPress={() => router.push({ pathname: '/diet/saved-meal/[id]', params: { id: m.id } })}
                />
              );
            })}
          </Card>
        )}
      </Screen>
    </>
  );
}
