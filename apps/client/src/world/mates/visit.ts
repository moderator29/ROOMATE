/**
 * A flatmate's visit to a shop with a room of its own: in at the door, across
 * the floor to the counter, and out again when the timetable says. Where the
 * door and the counter are, the room's own data say.
 */

import { CLOCK, MOVEMENT, OUTINGS, type InteriorDef } from '@roomate/content';
import { findPath, isWalkable, navGridFor, type Obstacles } from '@roomate/sim';

export interface VisitPlan {
  readonly points: readonly { readonly x: number; readonly z: number }[];
  readonly metres: number;
  /** The way he looks at the counter, radians. */
  readonly facing: number;
}

export interface VisitPose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly busy: boolean;
}

const DEG = Math.PI / 180;
/** Beside where the player is served, not on it. */
const ASIDE_M = [1.3, -1.3, 0.9, -0.9] as const;

const lengthOf = (points: VisitPlan['points']): number =>
  points.reduce((sum, point, k) => {
    const before = points[k - 1];
    return before === undefined ? 0 : sum + Math.hypot(point.x - before.x, point.z - before.z);
  }, 0);

export function visitPlan(room: InteriorDef, solids: Obstacles): VisitPlan | null {
  const door = room.spawnPoints[0];
  const counter = room.objects.find(
    ({ kind, interactAt }) => kind === 'counter' && interactAt !== undefined,
  )?.interactAt;
  if (door === undefined || counter === undefined) return null;
  const facing = counter.facing * DEG;
  const beside = ASIDE_M.map((aside) => ({
    x: counter.x + Math.cos(facing) * aside,
    z: counter.z - Math.sin(facing) * aside,
  })).find(({ x, z }) => isWalkable(x, z, MOVEMENT.radius, solids));
  if (beside === undefined) return null;
  const points = [{ x: door.x, z: door.z }, ...findPath(navGridFor(room), door, beside), beside];
  return { points, metres: lengthOf(points), facing };
}

const heading = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  Math.atan2(b.x - a.x, b.z - a.z);

/** Where he is, so many minutes after he came in and before he goes. */
export function visitPose(plan: VisitPlan, since: number, left: number): VisitPose {
  const metresIn = (minutes: number): number =>
    Math.max(0, minutes) * (CLOCK.secondsPerSimHour / 60) * OUTINGS.pace;
  const leaving = metresIn(left) < plan.metres;
  let along = Math.min(plan.metres, leaving ? metresIn(left) : metresIn(since));
  if (along >= plan.metres) {
    const { x, z } = plan.points.at(-1) ?? { x: 0, z: 0 };
    return { x, z, facing: plan.facing, busy: true };
  }
  for (let k = 1; k < plan.points.length; k += 1) {
    const a = plan.points[k - 1];
    const b = plan.points[k];
    if (a === undefined || b === undefined) break;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (along > length) {
      along -= length;
      continue;
    }
    const t = length === 0 ? 0 : along / length;
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      facing: leaving ? heading(b, a) : heading(a, b),
      busy: false,
    };
  }
  const { x, z } = plan.points.at(-1) ?? { x: 0, z: 0 };
  return { x, z, facing: plan.facing, busy: true };
}
