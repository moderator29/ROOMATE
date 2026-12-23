/**
 * The next room's furniture is not drawn across this one.
 *
 * The lens stands outside the room he is in and looks through its near walls
 * (`wallFade.ts`). What stood behind such a wall was still drawn, so from the
 * bathroom the end of the bed next door filled a corner of the picture. A
 * piece behind a wall goes when, from the lens, its top is seen against
 * floor on his side of that wall. One that covers only its own room stays.
 */

import type { Standing } from './foregroundFade.ts';

type Vec3 = readonly [number, number, number];
type Spot = readonly [x: number, z: number];

/** A full-height wall on the plan. Its doors count as wall: a leaf hangs in each. */
export interface SeenThrough {
  readonly from: Spot;
  readonly to: Spot;
}

/** A piece that is away is judged this much taller, in metres, so it does not come and go. */
const BACK = 0.15;
/** Where a line over a piece as tall as the lens meets the floor, near enough, in metres. */
const FAR = 40;

const side = (a: Spot, b: Spot, p: Spot): number =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** Whether the way from one spot to another goes through the wall. */
function parts(wall: SeenThrough, a: Spot, b: Spot): boolean {
  return (
    side(wall.from, wall.to, a) * side(wall.from, wall.to, b) < 0 &&
    side(a, b, wall.from) * side(a, b, wall.to) < 0
  );
}

/** Where the line from the lens over `at`, at height `top`, comes down to the floor. */
function landing(eye: Vec3, at: Spot, top: number): Spot {
  const dx = at[0] - eye[0];
  const dz = at[1] - eye[2];
  const reach = Math.min(top < eye[1] ? eye[1] / (eye[1] - top) : FAR, FAR);
  return [eye[0] + dx * reach, eye[2] + dz * reach];
}

/** Further than this from every wall it is on none of the walls given, in metres. */
const AT_WALL = 0.9;

const spots = new WeakMap<
  Standing,
  { readonly walls: readonly SeenThrough[]; readonly at: Vec3 }
>();

/** The spot on the nearest wall to a piece that is fixed to one; its own middle where no wall is near. */
export function wallSpotOf(thing: Standing, walls: readonly SeenThrough[]): Vec3 {
  const known = spots.get(thing);
  if (known?.walls === walls) return known.at;
  let at: Vec3 = [thing.x, thing.top, thing.z];
  let nearest = AT_WALL;
  for (const { from, to } of walls) {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const along = ((thing.x - from[0]) * dx + (thing.z - from[1]) * dz) / (dx * dx + dz * dz);
    const t = Math.min(1, Math.max(0, along));
    const x = from[0] + t * dx;
    const z = from[1] + t * dz;
    const gap = Math.hypot(thing.x - x, thing.z - z);
    if (gap >= nearest) continue;
    nearest = gap;
    at = [x, thing.top, z];
  }
  spots.set(thing, { walls, at });
  return at;
}

export function acrossTheWall(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  walls: readonly SeenThrough[],
  gone = false,
): boolean {
  const him: Spot = [focus[0], focus[2]];
  const middle: Spot = [thing.x, thing.z];
  const between = walls.filter((wall) => parts(wall, middle, him));
  if (between.length === 0) return false;
  const cos = Math.cos(thing.turn);
  const sin = Math.sin(thing.turn);
  const top = thing.top + (gone ? BACK : 0);
  for (const [u, v] of [
    [0, 0],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ] as const) {
    const x = u * thing.halfWidth;
    const z = v * thing.halfDepth;
    const seen = landing(eye, [thing.x + x * cos + z * sin, thing.z - x * sin + z * cos], top);
    if (between.some((wall) => parts(wall, middle, seen))) return true;
  }
  return false;
}
