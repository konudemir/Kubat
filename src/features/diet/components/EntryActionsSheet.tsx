import { router } from 'expo-router';
import { useState } from 'react';

import { Divider, ListItem, Sheet } from '@/components';
import { confirm } from '@/lib/confirm';
import type { MealEntryItemRow, MealEntryRow } from '@/lib/db-types';
import { addDays, formatDayLabel, today } from '@/lib/dates';
import { toast } from '@/lib/toast';
import { copyMeal, deleteMeal, saveSavedMeal, setEntryFavorite, toMealItem } from '../api/mutations';
import { t } from '@/lib/i18n';
import { startDraftFrom } from '../state/draft';
import { slotForTime } from '../types';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';

/** Actions for a logged meal: edit, favorite, copy, save as meal, delete. */
export function EntryActionsSheet({ entry: current, items, onClose }: { entry: MealEntryRow | null; items: MealEntryItemRow[]; onClose: () => void }) {
  const [pickDate, setPickDate] = useState(false);
  // Keep showing the last entry while the sheet slides out (closing sets `current` to null).
  const [entry, setEntry] = useState(current);
  if (current && current !== entry) {
    setEntry(current);
    setPickDate(false);
  }
  if (!entry) return null;
  const mine = items.filter((i) => i.meal_entry_id === entry.id);
  const copyTo = (d: string) => {
    copyMeal(entry, mine, d);
    toast.success(t('Copied to {day}', { day: formatDayLabel(d) }));
    setPickDate(false);
    onClose();
  };
  return (
    <>
      <Sheet visible={!!current && !pickDate} onClose={onClose} title={entry.title || t('Meal')}>
        <ListItem icon="pencil" title={t('Edit')} onPress={() => (onClose(), router.push({ pathname: '/diet/review', params: { entryId: entry.id, date: entry.date } }))} />
        <ListItem
          icon={entry.is_favorite ? 'star' : 'star'}
          title={entry.is_favorite ? t('Remove from favorites') : t('Add to favorites')}
          onPress={() => (setEntryFavorite(entry, !entry.is_favorite), onClose())}
        />
        <ListItem
          icon="repeat"
          title={t('Log again with changes')}
          subtitle={t('Today, as a new meal. Adjust the amounts first')}
          onPress={() => {
            startDraftFrom(today(), slotForTime(), entry.title, mine.map(toMealItem));
            onClose();
            router.push({ pathname: '/diet/review', params: { back: '1' } });
          }}
        />
        <Divider />
        <ListItem icon="copy" title={t('Copy to today')} onPress={() => copyTo(today())} />
        <ListItem icon="arrow-right-circle" title={t('Copy to next day')} onPress={() => copyTo(addDays(entry.date, 1))} />
        <ListItem icon="calendar" title={t('Copy to date…')} onPress={() => setPickDate(true)} />
        <ListItem
          icon="bookmark"
          title={t('Save as reusable meal')}
          onPress={() => {
            saveSavedMeal({ name: entry.title || t('Saved meal') }, mine.map(toMealItem));
            toast.success(t('Saved to Saved meals'));
            onClose();
          }}
        />
        <Divider />
        <ListItem
          icon="trash"
          danger
          title={t('Delete')}
          onPress={async () => {
            if (await confirm(t('Delete this meal?'), entry.title, t('Delete'))) {
              deleteMeal(entry, items);
              onClose();
            }
          }}
        />
      </Sheet>
      <DayPickerSheet visible={!!current && pickDate} value={entry.date} onSelect={copyTo} onClose={() => (setPickDate(false), onClose())} title={t('Copy to date')} />
    </>
  );
}
