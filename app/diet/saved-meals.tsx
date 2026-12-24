import { Stack } from 'expo-router';

import { Button, Card, EmptyState, Icon, ListItem, Screen, SkeletonList } from '@/components';
import { useSavedMealItems, useSavedMeals } from '@/features/diet/api/queries';
import { sumMacros } from '@/features/diet/logic/totals';
import { icon, spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';

export default function SavedMeals() {
  const meals = useSavedMeals();
  const items = useSavedMealItems();
  return (
    <>
      <Stack.Screen options={{ title: t('Saved meals') }} />
      <Screen onRefresh={() => (meals.refetch(), items.refetch())} refreshing={meals.isRefetching}>
        <Button title={t('Build a new meal')} icon="plus" onPress={() => router.push('/diet/saved-meal/new')} />
        {meals.isLoading ? (
          <SkeletonList />
        ) : !meals.data?.length ? (
          <EmptyState icon="bookmark" title={t('No saved meals')} message={t('Save a logged meal from its ⋮ menu, or build one here.')} />
        ) : (
          <Card padded={false} style={{ paddingHorizontal: spacing.lg }}>
            {meals.data.map((m) => {
              const tv = sumMacros((items.data ?? []).filter((i) => i.saved_meal_id === m.id));
              return (
                <ListItem
                  key={m.id}
                  title={m.name}
                  subtitle={`${Math.round(tv.calories)} kcal · ${t('P')} ${Math.round(tv.protein_g)} · ${t('C')} ${Math.round(tv.carbs_g)} · ${t('F')} ${Math.round(tv.fat_g)}`}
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
