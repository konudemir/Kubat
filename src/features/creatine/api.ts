/** Creatine log: one row per day taken (offline queue via src/lib/db.ts). */
import { fetchAll, remove, save, useRows } from '@/lib/db';
import type { CreatineLogRow } from '@/lib/db-types';
import { currentUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { stableUuid } from '@/features/workouts/logic/starterTemplates';
import { cmp } from '@/lib/order';

export function useCreatineLogs() {
  return useRows({
    table: 'creatine_logs',
    key: ['all'],
    fetch: () => fetchAll<CreatineLogRow>((f, tv) => supabase.from('creatine_logs').select('*').order('date').range(f, tv)),
    match: () => true,
    sort: (a, b) => cmp(a.date, b.date),
  });
}

const idFor = (uid: string, date: string) => stableUuid(`${uid}:creatine:${date}`);

/** Mark a day as taken (true) or undo it (false). */
export function setCreatineTaken(date: string, taken: boolean, doseG: number | null) {
  const uid = currentUserId();
  if (!uid) return;
  if (!taken) return remove('creatine_logs', idFor(uid, date));
  const now = new Date().toISOString();
  save('creatine_logs', { id: idFor(uid, date), user_id: uid, date, dose_g: doseG, created_at: now, updated_at: now });
}

/** Start date for chart markers / TDEE: the setup answer, else the first logged day. */
export function creatineStart(since: string | null, logs: readonly { date: string }[]): string | null {
  if (since) return since;
  return logs.length ? [...logs].map((l) => l.date).sort()[0] : null;
}
