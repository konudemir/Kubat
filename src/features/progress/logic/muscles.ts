/** Weekly sets per muscle (pure, tested). A working set counts 1 for each primary muscle, ½ for each secondary one. */

export type MuscleSet = { exercise_id: string; set_type: string; done?: boolean };
export type MuscleInfo = { primaryMuscles: readonly string[]; secondaryMuscles: readonly string[] };
export type MuscleVolume = { muscle: string; sets: number; perWeek: number };

export function setsPerMuscle(sets: readonly MuscleSet[], lookup: (exerciseId: string) => MuscleInfo | undefined, days: number): MuscleVolume[] {
  const weeks = Math.max(1, days / 7);
  const m = new Map<string, number>();
  for (const s of sets) {
    if (s.done === false || s.set_type === 'warmup') continue;
    const info = lookup(s.exercise_id);
    if (!info) continue;
    for (const p of info.primaryMuscles) m.set(p, (m.get(p) ?? 0) + 1);
    for (const p of info.secondaryMuscles) if (!info.primaryMuscles.includes(p)) m.set(p, (m.get(p) ?? 0) + 0.5);
  }
  return [...m.entries()]
    .map(([muscle, n]) => ({ muscle, sets: n, perWeek: Math.round((n / weeks) * 10) / 10 }))
    .sort((a, b) => b.sets - a.sets || a.muscle.localeCompare(b.muscle));
}
