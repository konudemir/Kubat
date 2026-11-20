import { router } from 'expo-router';
import { useState } from 'react';

import { CalendarSheet, Divider, ListItem, Sheet } from '@/components';
import { confirm } from '@/lib/confirm';
import type { MealEntryItemRow, MealEntryRow } from '@/lib/db-types';
import { addDays, formatDayLabel, today } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { copyMeal, deleteMeal, saveSavedMeal, setEntryFavorite, toMealItem } from '../api/mutations';

/** Actions for a logged meal: edit, favorite, copy, save as meal, delete. */
export function EntryActionsSheet({ entry, items, onClose }: { entry: MealEntryRow | null; items: MealEntryItemRow[]; onClose: () => void }) {
  const [pickDate, setPickDate] = useState(false);
  if (!entry) return null;
  const mine = items.filter((i) => i.meal_entry_id === entry.id);
  const copyTo = (d: string) => {
    copyMeal(entry, mine, d);
    toast.success(`Copied to ${formatDayLabel(d)}`);
    onClose();
  };
  return (
    <>
      <Sheet visible={!pickDate} onClose={onClose} title={entry.title || 'Meal'}>
        <ListItem icon="create-outline" title="Edit" onPress={() => (onClose(), router.push({ pathname: '/diet/review', params: { entryId: entry.id, date: entry.date } }))} />
        <ListItem
          icon={entry.is_favorite ? 'star' : 'star-outline'}
          title={entry.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
          onPress={() => (setEntryFavorite(entry, !entry.is_favorite), onClose())}
        />
        <Divider />
        <ListItem icon="copy-outline" title="Copy to today" onPress={() => copyTo(today())} />
        <ListItem icon="arrow-forward-circle-outline" title="Copy to next day" onPress={() => copyTo(addDays(entry.date, 1))} />
        <ListItem icon="calendar-outline" title="Copy to date…" onPress={() => setPickDate(true)} />
        <ListItem
          icon="bookmark-outline"
          title="Save as reusable meal"
          onPress={() => {
            saveSavedMeal({ name: entry.title || 'Saved meal' }, mine.map(toMealItem));
            toast.success('Saved to Saved meals');
            onClose();
          }}
        />
        <Divider />
        <ListItem
          icon="trash-outline"
          danger
          title="Delete"
          onPress={async () => {
            if (await confirm('Delete this meal?', entry.title)) {
              deleteMeal(entry, items);
              onClose();
            }
          }}
        />
      </Sheet>
      <CalendarSheet visible={pickDate} value={entry.date} onSelect={copyTo} onClose={() => (setPickDate(false), onClose())} title="Copy to date" />
    </>
  );
}
