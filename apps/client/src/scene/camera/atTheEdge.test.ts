/**
 * He runs along a wall or straight on, through a door, and on to one side or
 * straight, at every door of every home. All of him may be in the picture and
 * he still hangs at its edge: so it is his middle that is asked for.
 */
import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  FLAT_3C,
  INTERIORS,
  interiorSetting,
  LOFT_3B,
  type InteriorDef,
} from '@roomate/content';
import { buildObstacles, isWalkable } from '@roomate/sim';
import { doorways, type Doorway } from '../autoDoors.ts';
import { longest, UPRIGHT, Walk, type Frame } from './walkThrough.testkit.ts';

const DEG = Math.PI / 180;
/** How far to a side of the door he comes from and goes to, in metres; none is straight on. */
const SIDES = [0, 1.8, -1.8] as const;
/** Out of the middle three fifths of the picture he is at its edge. */
const MIDDLE = 0.6;
const FOR_S = 0.15;

type Spot = readonly [x: number, z: number];

const atTheEdge =
  (aspect: number) =>
  ({ x, z, eye, looks, fov }: Frame): boolean => {
    const off = Math.atan2(x - eye.x, z - eye.z) - looks * DEG;
    const wide = Math.tan((fov / 2) * DEG) * aspect;
    return Math.cos(off) <= 0 || Math.abs(Math.tan(off)) > wide * MIDDLE;
  };

/** The longest he hangs at the edge on each way through a door, in seconds. */
function crossings(place: InteriorDef, door: Doorway, aspect: number): number[] {
  const obstacles = buildObstacles(place);
  const free = ([x, z]: Spot): boolean =>
    x > 0.4 &&
    z > 0.4 &&
    x < place.width - 0.4 &&
    z < place.depth - 0.4 &&
    isWalkable(x, z, 0.36, obstacles);
  return [1, -1].flatMap((side) => {
    const [nx, nz] = [Math.sin(door.angle) * side, Math.cos(door.angle) * side];
    const spot = (out: number, along: number): Spot => [
      door.x + nx * out - nz * along,
      door.z + nz * out + nx * along,
    ];
    const [before, after] = [spot(0.55, 0), spot(-0.55, 0)];
    return SIDES.flatMap((from) =>
      SIDES.flatMap((to) => {
        const start = from === 0 ? spot(2.2, 0) : spot(0.75, from);
        const end = to === 0 ? spot(-2.2, 0) : spot(-0.75, to);
        if (![start, before, after, end].every(free)) return [];
        const facing = Math.atan2(before[0] - start[0], before[1] - start[1]);
        const walk = new Walk(place, { x: start[0], z: start[1], facing }, aspect);
        walk.stand(0.6);
        const set = walk.frames.length;
        for (const [x, z] of [before, after, end]) walk.to(x, z, true);
        walk.stand(0.4);
        walk.done();
        return [longest(walk.frames.slice(set), atTheEdge(aspect)).s];
      }),
    );
  });
}

const HOMES = [
  ...new Map(
    [FLAT_3B, LOFT_3B, FLAT_3C, ...Object.values(INTERIORS)].map((place) => [place.id, place]),
  ).values(),
].filter(({ id }) => interiorSetting(id).openAir !== true);

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('through the doors of every home, %s', (_, aspect) => {
  it('leaves him at the edge of the picture hardly ever, and never for long', () => {
    const all = HOMES.flatMap((place) =>
      doorways(place.walls, place.objects).flatMap((door) => crossings(place, door, aspect)),
    );
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter((s) => s > FOR_S).length / all.length).toBeLessThan(0.05);
    expect(Math.max(...all)).toBeLessThan(0.3);
  }, 60_000);
});
