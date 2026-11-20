import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipRow, Screen, Segmented } from '@/components';
import { AiDescribe } from '@/features/diet/components/AiDescribe';
import { FavoritesList, FoodsList, RecentList, SavedMealsList } from '@/features/diet/components/QuickAdd';
import { useMealDraft } from '@/features/diet/state/draft';
import { MEAL_SLOTS, SLOT_LABEL } from '@/features/diet/types';
import { formatDayLabel, today } from '@/lib/dates';
import { spacing } from '@/theme';

type Source = 'ai' | 'recent' | 'favorites' | 'saved' | 'foods';

export default function AddMeal() {
  const draft = useMealDraft();
  // Opened without a fresh draft (deep link / cleared draft): log to today.
  useEffect(() => {
    if (!useMealDraft.getState().date) useMealDraft.getState().set({ date: today() });
  }, []);
  const [source, setSource] = useState<Source>('ai');
  return (
    <>
      <Stack.Screen options={{ title: `Add · ${draft.date ? formatDayLabel(draft.date) : "Today"}` }} />
      <Screen>
        <ChipRow>
          {MEAL_SLOTS.map((s) => (
            <Chip key={s} label={SLOT_LABEL[s]} selected={draft.slot === s} onPress={() => draft.set({ slot: s })} />
          ))}
        </ChipRow>
        <Segmented<Source>
          value={source}
          onChange={setSource}
          options={[
            { value: 'ai', label: 'Describe' },
            { value: 'recent', label: 'Recent' },
            { value: 'favorites', label: '★' },
            { value: 'saved', label: 'Meals' },
            { value: 'foods', label: 'Foods' },
          ]}
        />
        <View style={{ gap: spacing.md }}>
          {source === 'ai' ? <AiDescribe /> : null}
          {source === 'recent' ? <RecentList day={draft.date} slot={draft.slot} /> : null}
          {source === 'favorites' ? <FavoritesList day={draft.date} slot={draft.slot} /> : null}
          {source === 'saved' ? <SavedMealsList day={draft.date} slot={draft.slot} /> : null}
          {source === 'foods' ? <FoodsList day={draft.date} slot={draft.slot} /> : null}
        </View>
      </Screen>
    </>
  );
}
