/**
 * A typed walk, taken round what stands in its way.
 *
 * A scene's paths are typed off the plan, two or three points at a time, and
 * the room has been furnished since: a line from the sofa to the door went
 * through the coffee table, and so did the raccoon. A stretch with something
 * in it is routed as a roommate would walk it (`navigate.ts`); a clear one is
 * left exactly as it was typed. He still leaves and arrives on the second.
 */

import type { Blocking, InteriorDef, PlanPoint } from '@roomate/content';
import { buildNavGrid, findPath, stageFloor, type NavGrid } from '@roomate/sim';

type Floor = (x: number, z: number) => boolean;

/** How finely a stretch is felt along, metres. */
const FEEL_M = 0.05;

function isClear([ax, az]: PlanPoint, [bx, bz]: PlanPoint, floor: Floor): boolean {
  const count = Math.ceil(Math.hypot(bx - ax, bz - az) / FEEL_M);
  /* Its two ends are marks: whether there is floor under those is settled later (`keepApart`). */
  for (let i = 1; i < count; i += 1) {
    const k = i / count;
    if (!floor(ax + (bx - ax) * k, az + (bz - az) * k)) return false;
  }
  return true;
}

/** The corners worth turning at: from each, on to the furthest one in plain sight. */
function pulledTight(points: readonly PlanPoint[], floor: Floor): PlanPoint[] {
  const out: PlanPoint[] = [];
  let i = 0;
  for (;;) {
    const here = points[i];
    if (here === undefined) return out;
    out.push(here);
    let next = i + 1;
    for (let j = points.length - 1; j > next; j -= 1) {
      const there = points[j];
      if (there !== undefined && isClear(here, there, floor)) next = j;
    }
    i = next;
  }
}

type Path = readonly PlanPoint[];

/** Takes a typed path round the furniture of one room. */
export function pathFinder(room: InteriorDef): (path: Path) => Path {
  const floor = stageFloor(room);
  /* Most scenes need no route, so the grid is only made for one that does. */
  let made: NavGrid | null = null;
  const routed = (from: PlanPoint, to: PlanPoint): PlanPoint[] => {
    const grid =
      made ?? buildNavGrid({ ...room, objects: room.objects.filter((o) => o.kind !== 'door') });
    made = grid;
    const corners = findPath(grid, { x: from[0], z: from[1] }, { x: to[0], z: to[1] });
    return pulledTight([from, ...corners.map(({ x, z }): PlanPoint => [x, z]), to], floor);
  };
  return (path) => {
    const [first] = path;
    if (first === undefined) return path;
    const round = [first];
    path.slice(1).forEach((to, i) => {
      const from = path[i] ?? first;
      round.push(...(isClear(from, to, floor) ? [to] : routed(from, to).slice(1)));
    });
    return round;
  };
}

/** A raccoon's time in a scene, with every walk in it taken round the furniture. */
export function roundTheFurniture(
  blocking: readonly Blocking[],
  room: InteriorDef,
): readonly Blocking[] {
  const round = pathFinder(room);
  return blocking.map((beat) =>
    beat.path === undefined || beat.working === true ? beat : { ...beat, path: round(beat.path) },
  );
}
