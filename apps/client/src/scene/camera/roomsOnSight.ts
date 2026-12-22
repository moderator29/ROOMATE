/**
 * The rooms on the line from the lens to him.
 *
 * Two things must agree about that line. The wall fade clears whatever wall
 * stands on it, so the room behind a cleared wall is looked straight into;
 * and a home that draws only the rooms in view must therefore draw every
 * room the line passes through, or a cleared wall opens onto nothing. Both
 * ask this one question.
 *
 * It answers for the sight line only, on the plan. What else is in the
 * frame (a room seen through a doorway to one side) is the culling's own
 * business. Pure, and it allocates only its answer.
 */

import type { RoomSpan } from '../roomFrame.ts';

/** A point on the plan, in metres. */
export interface PlanPoint {
  readonly x: number;
  readonly z: number;
}

/** Does the stretch from `a` to `b` touch the room, grown by `margin` all round? */
function crosses(room: RoomSpan, a: PlanPoint, b: PlanPoint, margin: number): boolean {
  let enter = 0;
  let leave = 1;
  const spans = [
    [a.x, b.x - a.x, room.x[0] - margin, room.x[1] + margin],
    [a.z, b.z - a.z, room.z[0] - margin, room.z[1] + margin],
  ] as const;
  for (const [from, run, lo, hi] of spans) {
    if (run === 0) {
      if (from < lo || from > hi) return false;
      continue;
    }
    const one = (lo - from) / run;
    const other = (hi - from) / run;
    enter = Math.max(enter, Math.min(one, other));
    leave = Math.min(leave, Math.max(one, other));
    if (enter > leave) return false;
  }
  return true;
}

/**
 * Which rooms the sight line passes through, as their places in `rooms`, in
 * the order given. The room he stands in and the room the lens stands in
 * (if it is in one) are always among them. `margin` is a wall's thickness:
 * a line that runs along a wall counts for the rooms on both sides of it.
 */
export function roomsOnSight(
  rooms: readonly RoomSpan[],
  lens: PlanPoint,
  focus: PlanPoint,
  margin = 0,
): number[] {
  const found: number[] = [];
  rooms.forEach((room, index) => {
    if (crosses(room, lens, focus, margin)) found.push(index);
  });
  return found;
}
