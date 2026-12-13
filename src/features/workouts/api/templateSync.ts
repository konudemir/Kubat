/** Templates following a finished workout (the "Update template?" question). */
import type { TemplateExerciseRow, TemplateRow } from '@/lib/db-types';
import { queryClient } from '@/lib/query';
import { supabase } from '@/lib/supabase';
import { applyValues, doneExercises, templateWouldChange, type TemplateUpdateMode, type TplExercise } from '../logic/templateUpdate';
import type { ActiveWorkout } from '../types';
import { saveTemplate, templateRowToDraft, type TemplateDraftExercise } from './mutations';

async function templateRowsOf(templateId: string): Promise<{ tpl: TemplateRow | null; rows: TemplateExerciseRow[] }> {
  let tpl = queryClient.getQueryData<TemplateRow[]>(['workout_templates', 'all'])?.find((x) => x.id === templateId) ?? null;
  let rows = queryClient.getQueryData<TemplateExerciseRow[]>(['template_exercises', 'all'])?.filter((r) => r.template_id === templateId) ?? null;
  try {
    if (!tpl) tpl = (await supabase.from('workout_templates').select('*').eq('id', templateId).maybeSingle()).data ?? null;
    if (!rows) rows = (await supabase.from('template_exercises').select('*').eq('template_id', templateId)).data ?? [];
  } catch {
    // offline: use what's cached
  }
  return { tpl, rows: [...(rows ?? [])].sort((a, b) => a.position - b.position) };
}

const draftToTpl = (d: TemplateDraftExercise): TplExercise => ({ exerciseId: d.exerciseId, name: d.name, restSeconds: d.restSeconds, notes: d.notes, supersetId: d.supersetId ?? null, sets: d.sets, alternatives: d.alternatives ?? [] });
const tplToDraft = (e: TplExercise, i: number): TemplateDraftExercise => ({ key: String(i), exerciseId: e.exerciseId, name: e.name, restSeconds: e.restSeconds, notes: e.notes, supersetId: e.supersetId ?? null, sets: e.sets, alternatives: e.alternatives ?? [] });

/** Whether finishing `w` could change its template (null = no template to change). */
export async function templateChangeFor(w: ActiveWorkout): Promise<boolean> {
  if (!w.templateId || w.editing) return false;
  const { tpl, rows } = await templateRowsOf(w.templateId);
  if (!tpl) return false;
  return templateWouldChange(rows.map(templateRowToDraft).map(draftToTpl), doneExercises(w));
}

/** Update the workout's template: 'values' = new sets for the exercises done, 'all' = the template becomes this workout. */
export async function updateTemplateFromWorkout(w: ActiveWorkout, mode: TemplateUpdateMode): Promise<void> {
  if (mode === 'keep' || !w.templateId) return;
  const { tpl, rows } = await templateRowsOf(w.templateId);
  if (!tpl) return;
  const done = doneExercises(w);
  if (!done.length) return;
  const next = mode === 'all' ? done : applyValues(rows.map(templateRowToDraft).map(draftToTpl), done);
  saveTemplate(tpl, next.map(tplToDraft), rows);
}
