/**
 * The Green on the map: its lake, its islet and footbridge, the two paths and
 * the boathouse, read from the plan the park itself is built from.
 */

import {
  GREEN_COLOURS,
  GREEN_LOOP,
  GREEN_PLAN,
  GREEN_SHORE,
  GREEN_TREES,
  GREEN_WALK,
  greenDistance,
  greenHouse,
  greenInside,
  greenPoint,
  type GreenSpot,
} from '@roomate/content';
import { GREEN_ID, greenOrigin } from '../greenGate.ts';
import { boxOf, inRing, lineGap, rollFrom, roundedBox } from './shapes.ts';
import type { CityPoint, DrawnArea, DrawnRoad, DrawnSolid, DrawnTree } from './types.ts';

const { bounds, islet, bridge, boathouse, loop, walk } = GREEN_PLAN;
/** The wood on the banks: a tree every so many metres, and none this near a path or the water. */
const WOOD = { step: 11, path: 4.5, shore: 7, trees: 0.62 } as const;

const inCity = ({ x, z }: GreenSpot): CityPoint => {
  const origin = greenOrigin();
  return { x: origin.x + x, z: origin.z + z };
};

let ring: readonly CityPoint[] | null = null;

/** The hedge line, which is as far as a raccoon may go. */
function hedge(): readonly CityPoint[] {
  if (ring !== null) return ring;
  const a = inCity({ x: bounds.minX, z: bounds.minZ });
  const b = inCity({ x: bounds.maxX, z: bounds.maxZ });
  ring = roundedBox({ minX: a.x, maxX: b.x, minZ: a.z, maxZ: b.z }, 34);
  return ring;
}

/** Whether a point is in the park or this near its hedge: nobody else builds there. */
export function inPark(x: number, z: number, margin: number): boolean {
  return inRing(hedge(), x, z) || lineGap([...hedge(), ...hedge().slice(0, 1)], x, z) < margin + 4;
}

const DISTRICT = { district: GREEN_ID, state: 'open' } as const;

/** The lawn is laid first and the lake over it, so the lawn is ground, as a wood is. */
export function parkAreas(): readonly DrawnArea[] {
  const isle = inCity(greenPoint(islet.at));
  return [
    { id: 'the-green/lawn', kind: 'park', ring: hedge(), state: 'scenery', district: null },
    { id: 'the-green/lake', kind: 'water', ring: GREEN_SHORE.map(inCity), ...DISTRICT },
    {
      id: 'the-green/islet',
      kind: 'park',
      ring: roundedBox(boxOf(isle.x, isle.z, islet.radius * 2, islet.radius * 2), islet.radius),
      ...DISTRICT,
    },
  ];
}

const path = (id: string, points: readonly CityPoint[], width: number): DrawnRoad => ({
  id: `the-green/${id}`,
  name: null,
  rank: 'path',
  points,
  width,
  pavement: 0,
  drivable: false,
  ...DISTRICT,
});

export function parkPaths(): readonly DrawnRoad[] {
  const round = GREEN_LOOP.map(inCity);
  return [
    path('loop', [...round, ...round.slice(0, 1)], loop.width),
    path('walk', GREEN_WALK.map(inCity), walk.width),
    path(
      'bridge',
      [bridge.from, bridge.to].map((at) => inCity(greenPoint(at))),
      bridge.width,
    ),
  ];
}

export function parkSolids(): readonly DrawnSolid[] {
  const house = greenHouse();
  /* Its plan is measured from the lake front; the drawing's from the middle. */
  const middle = inCity(house.world(0, -boathouse.depth / 2));
  return [
    {
      id: 'the-green/boathouse',
      group: null,
      place: null,
      x: middle.x,
      z: middle.z,
      width: boathouse.width,
      depth: boathouse.depth,
      out: house.turn,
      base: 0,
      height: boathouse.eaves + 3,
      floors: 1,
      shape: 'gable',
      face: 'house',
      wall: GREEN_COLOURS.boards,
      roof: GREEN_COLOURS.tiles,
      shop: null,
      rank: 'major',
      ...DISTRICT,
    },
  ];
}

export function parkTrees(): readonly DrawnTree[] {
  const roll = rollFrom('the-green/wood');
  const tree = (at: CityPoint, r: number, tall: boolean): DrawnTree => ({
    ...at,
    r,
    kind: tall ? 'tall' : 'round',
    tone: roll(),
    state: 'open',
  });
  const named = GREEN_TREES.map(({ at, spread, species }) =>
    tree(inCity(greenPoint(at)), Math.min(4.6, spread * 0.42), species === 'young-birch'),
  );
  const house = greenHouse();
  const wood: DrawnTree[] = [];
  for (let x: number = bounds.minX; x < bounds.maxX; x += WOOD.step)
    for (let z: number = bounds.minZ; z < bounds.maxZ; z += WOOD.step) {
      const at = { x: x + roll() * WOOD.step, z: z + roll() * WOOD.step };
      const stands = roll() < WOOD.trees;
      const city = inCity(at);
      if (
        !stands ||
        !inRing(hedge(), city.x, city.z) ||
        greenInside(GREEN_SHORE, at.x, at.z) ||
        greenDistance(GREEN_SHORE, true, at.x, at.z) < WOOD.shore ||
        greenDistance(GREEN_LOOP, true, at.x, at.z) < WOOD.path ||
        greenDistance(GREEN_WALK, false, at.x, at.z) < WOOD.path ||
        Math.hypot(house.at.x - at.x, house.at.z - at.z) < boathouse.depth + 4
      )
        continue;
      wood.push(tree(city, 3.2 + roll() * 1.6, roll() < 0.3));
    }
  return [...named, ...wood];
}
