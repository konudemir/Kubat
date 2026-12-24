/** "Was <date> a full day of eating?" answers (offline queue via src/lib/db.ts). */
import { useMemo } from 'react';

import { fetchAll, save, useRows } from '@/lib/db';
import type { DietDayFlagRow } from '@/lib/db-types';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import { flagsByDay, partialDays, type DayFlagStatus } from '../logic/dayFlags';
import { cmp } from '@/lib/order';

export function useDayFlagRows() {
  return useRows({
    table: 'diet_day_flags',
    key: ['all'],
    fetch: () => fetchAll<DietDayFlagRow>((f, tv) => supabase.from('diet_day_flags').select('*').order('date').range(f, tv)),
    match: () => true,
    sort: (a, b) => cmp(a.date, b.date),
  });
}

/** Answers by day + the set of days answered "No" (excluded from summaries and TDEE). */
export function useDayFlags() {
  const q = useDayFlagRows();
  return useMemo(() => {
    const flags = flagsByDay(q.data ?? []);
    return { flags, partial: partialDays(flags), loaded: q.isSuccess };
  }, [q.data, q.isSuccess]);
}

/** One row per (user, date): the id is derived from both, so every device upserts the same row. */
export function setDayFlags(answers: { date: string; status: DayFlagStatus }[]) {
  const uid = currentUserId();
  if (!uid || !answers.length) return;
  const now = new Date().toISOString();
  save(
    'diet_day_flags',
    answers.map((a) => ({ id: stableUuid(`${uid}:dayflag:${a.date}`), user_id: uid, date: a.date, status: a.status, created_at: now, updated_at: now })),
  );
}
