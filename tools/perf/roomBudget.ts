/** What a room was found to cost, and whether that is too much. */

import { ROOM_BUDGET } from '../../packages/content/src/perf/budgets.ts';

export interface RoomCost {
  readonly id: string;
  /** Calls and triangles of each frame looked at. */
  readonly frames: readonly (readonly [calls: number, triangles: number])[];
}

const middle = (values: readonly number[]): number =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** The usual frame: one that also took a still shadow again is not what a room costs. */
export function usual({ frames }: RoomCost): {
  readonly calls: number;
  readonly triangles: number;
} {
  return {
    calls: middle(frames.map(([calls]) => calls)),
    triangles: Math.round(middle(frames.map(([, triangles]) => triangles))),
  };
}

/** What is wrong with a room, in words. Empty when nothing is. */
export function roomFaults(room: RoomCost): string[] {
  const { calls, triangles } = usual(room);
  /* A room that was not drawn has not passed. */
  if (calls === 0) return ['Nothing was drawn.'];
  const faults: string[] = [];
  if (triangles > ROOM_BUDGET.triangles)
    faults.push(`${String(triangles)} triangles, over ${String(ROOM_BUDGET.triangles)}.`);
  if (calls > ROOM_BUDGET.drawCalls)
    faults.push(`${String(calls)} draw calls, over ${String(ROOM_BUDGET.drawCalls)}.`);
  return faults;
}

/** One share of the rooms, so a run can be cut into short ones: `2/4` is the second quarter. */
export function shareOf<T>(all: readonly T[], share: string | undefined): readonly T[] {
  if (share === undefined) return all;
  const [part = 0, of = 0] = share.split('/').map(Number);
  if (!(part >= 1 && part <= of)) throw new Error(`--part ${share}: say it as 2/4.`);
  return all.filter((_, at) => at % of === part - 1);
}
