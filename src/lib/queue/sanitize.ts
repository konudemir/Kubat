/**
 * Columns that no longer exist on the server. Writes queued by an older build
 * (or rows spread from an old cached row) may still carry them; PostgREST
 * rejects unknown columns, so they are stripped right before sending.
 * Pure + tested (__tests__/sanitize.test.ts).
 */
const DROPPED_COLUMNS: Record<string, readonly string[]> = {
  // Vitamins & minerals removed 2026-11-24 (migration 20261124100000_drop_micros).
  meal_entry_items: ['micros'],
  saved_meal_items: ['micros'],
  // `note` has no UI (always null) and will be dropped once no installed build sends it (2026-11-25: stop sending).
  weigh_ins: ['note'],
  body_measurements: ['note'],
};

export function stripDroppedColumns<R>(table: string, rows: readonly R[]): R[] {
  const cols = DROPPED_COLUMNS[table];
  if (!cols) return rows as R[];
  return rows.map((r) => {
    if (!r || typeof r !== 'object') return r;
    const copy = { ...(r as Record<string, unknown>) };
    for (const c of cols) delete copy[c];
    return copy as R;
  });
}
