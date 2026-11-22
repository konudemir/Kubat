/**
 * Superset helpers (pure, tested), shared by the live workout and the template
 * editor. Exercises with the same group id are done back to back; groups are
 * labelled A, B, C… by first appearance. Rest starts after the last exercise
 * of a group.
 */
export type Groupable = { supersetId?: string | null };

let seq = 0;
const defaultId = () => `ss${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Link item i with item i+1 (joining any group either is already in). */
export function linkWithNextAt<T extends Groupable>(list: readonly T[], i: number, makeId: () => string = defaultId): T[] {
  if (i < 0 || i >= list.length - 1) return [...list];
  const group = list[i].supersetId ?? list[i + 1].supersetId ?? makeId();
  const merge = [list[i].supersetId, list[i + 1].supersetId].filter((g): g is string => !!g && g !== group);
  return list.map((e, j) => (j === i || j === i + 1 || (e.supersetId && merge.includes(e.supersetId)) ? { ...e, supersetId: group } : e));
}

/** Remove item i from its group; a group left with one member is dissolved. */
export function unlinkAt<T extends Groupable>(list: readonly T[], i: number): T[] {
  const group = list[i]?.supersetId;
  if (!group) return [...list];
  const next = list.map((e, j) => (j === i ? { ...e, supersetId: null } : e));
  return next.filter((e) => e.supersetId === group).length === 1 ? next.map((e) => (e.supersetId === group ? { ...e, supersetId: null } : e)) : next;
}

/** Item i and i+1 are in the same superset. */
export const linkedWithNext = <T extends Groupable>(list: readonly T[], i: number) => !!list[i]?.supersetId && list[i].supersetId === list[i + 1]?.supersetId;

/** Label + position of item i in its superset (null when not in one with ≥ 2 members). */
export function supersetAt<T extends Groupable>(list: readonly T[], i: number): { label: string; restAfter: boolean; first: boolean; last: boolean } | null {
  const group = list[i]?.supersetId;
  if (!group) return null;
  const members = list.map((e, j) => (e.supersetId === group ? j : -1)).filter((j) => j >= 0);
  if (members.length < 2) return null;
  const order: string[] = [];
  for (const e of list) {
    const g = e.supersetId;
    if (!g || order.includes(g)) continue;
    if (list.filter((x) => x.supersetId === g).length >= 2) order.push(g);
  }
  const last = members[members.length - 1] === i;
  return { label: String.fromCharCode(65 + order.indexOf(group)), restAfter: last, first: members[0] === i, last };
}
