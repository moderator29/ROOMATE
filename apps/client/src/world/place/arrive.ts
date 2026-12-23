/**
 * Working out where a crossing puts a raccoon down.
 *
 * All of the thinking lives in `packages/world`'s `arriveThrough`, which is
 * pure and tested there. This is only the wiring: find the portal at the far
 * end that leads back, hand its interaction point over, and fall back to the
 * destination place's own `arrival` when there is no counterpart — which is
 * what happens on the way out onto a street.
 */

import {
  INTERIORS,
  MOVEMENT,
  SEED_PLACES,
  counterpartOf,
  interiorAt,
  interiorSetting,
  type InteriorDef,
  type PortalDef,
} from '@roomate/content';
import {
  arriveThrough,
  placeArrival,
  placeId,
  worldGraphFrom,
  type Landing,
  type Mouth,
} from '@roomate/world';
import { buildObstacles, clearanceAt, findPath, navGridFor, wallBetween } from '@roomate/sim';
import { buildingOnRow, streetDoorstep } from '../marketRowLayout.ts';

/** Built once. The world is data and it never changes while the tab is open. */
export const WORLD = worldGraphFrom(SEED_PLACES);

/** Every place the game can actually draw an interior for. */
export const WALKABLE: readonly string[] = Object.keys(INTERIORS);

/**
 * The doorstep a street portal comes out on.
 *
 * Outdoors there is no interior and no object table, so a counterpart
 * portal's `objectId` names a generated building instead. The building knows
 * where its own door is, which beats anything a place file could declare —
 * and it is why walking out of a shop now puts the player outside that shop
 * rather than outside their own front door.
 */
function doorstepFor(portal: PortalDef): Landing | null {
  const back = counterpartOf(portal);
  if (back === null) return null;
  if (interiorAt(back.from) !== null) return null;
  if (buildingOnRow(back.objectId) === null) return null;
  return streetDoorstep(back.objectId);
}

function mouthOf(portal: PortalDef): Mouth | null {
  const back = counterpartOf(portal);
  if (back === null) return null;
  const interior = interiorAt(back.from);
  const object = interior?.objects.find((candidate) => candidate.id === back.objectId);
  const at = object?.interactAt;
  if (at === undefined) return null;
  return { x: at.x, z: at.z, facing: at.facing };
}

/** How far in he is put down from the door's own spot, off a street into a shop or a hall and off anything else, metres, and in what steps it is tried. */
const STEP_IN = {
  street: 1.2,
  hall: 1.4,
  bigM2: 150,
  inside: 2.6,
  step: 0.2,
  aside: 0.8,
  round: 0.6,
  ownDoor: 1.5,
  offDoors: 2.6,
} as const;

/** Nearer than this to a wall across his way he looks at nothing else; a way through within `reach` he has gone by instead, `past` it. Metres. */
const FACES = { wall: 1.4, reach: 3.4, past: 0.9 } as const;

/**
 * In a hall as wide as a door mat he would come in facing plaster. He is a
 * few steps further on instead, just through the nearest way into the house.
 */
function facesIn(interior: InteriorDef, at: Landing): Landing {
  const [dx, dz] = [Math.sin(at.facing), Math.cos(at.facing)];
  const walls = interior.walls.filter(({ kind }) => kind !== 'low');
  const shut = walls.some(({ from: [x1, z1], to: [x2, z2], openings = [] }) => {
    const long = Math.hypot(x2 - x1, z2 - z1);
    const [ux, uz] = [(x2 - x1) / long, (z2 - z1) / long];
    const across = dx * uz - dz * ux;
    if (Math.abs(across) < 0.5) return false;
    const far = ((x1 - at.x) * uz - (z1 - at.z) * ux) / across;
    const along = (at.x + dx * far - x1) * ux + (at.z + dz * far - z1) * uz;
    return (
      far > 0 &&
      far < FACES.wall &&
      along > 0 &&
      along < long &&
      !openings.some((o) => Math.abs(o.at - along) < o.width / 2)
    );
  });
  if (!shut) return at;
  const grid = navGridFor(interior);
  let best: Landing | null = null;
  let least: number = FACES.reach;
  for (const {
    from: [x1, z1],
    to: [x2, z2],
    openings = [],
    kind,
  } of walls) {
    if (kind === 'exterior') continue;
    const long = Math.hypot(x2 - x1, z2 - z1);
    const [ux, uz] = [(x2 - x1) / long, (z2 - z1) / long];
    for (const { at: along } of openings) {
      const [x, z] = [x1 + ux * along, z1 + uz * along];
      const side = Math.sign((at.x - x) * uz - (at.z - z) * ux) || 1;
      const to = { x: x - uz * side * FACES.past, z: z + ux * side * FACES.past };
      const far = longOf(at, findPath(grid, at, to));
      if (far >= least) continue;
      least = far;
      best = { ...to, facing: Math.atan2(-uz * side, ux * side) };
    }
  }
  return best ?? at;
}

/** How long a way is, metres; endless where there is none. */
function longOf(
  from: { readonly x: number; readonly z: number },
  way: readonly { readonly x: number; readonly z: number }[],
): number {
  if (way.length === 0) return Number.POSITIVE_INFINITY;
  let long = 0;
  let last = from;
  for (const next of way) {
    long += Math.hypot(next.x - last.x, next.z - last.z);
    last = next;
  }
  return long;
}

/**
 * A door's own spot is where he stands to open it, a pace from the wall. Put
 * down there the camera behind him had no room to be in, and the first
 * picture was a door leaf and his back. So he comes in the way he was walking
 * until there is, as far as the floor is free: off the street into a shop, out
 * of a lift, off the stairs, and home through his own front door.
 */
function stepIn(interior: InteriorDef, at: Landing, kind: PortalDef['kind']): Landing {
  /* In a small shop a step more and the people in it are behind him. */
  const big = interior.width * interior.depth >= STEP_IN.bigM2;
  const metres = kind !== 'street' ? STEP_IN.inside : big ? STEP_IN.hall : STEP_IN.street;
  /* Through a door into a furnished room; off a stair or a lift he comes straight on. */
  const aside = kind === 'door' ? STEP_IN.aside : 0;
  const grid = navGridFor(interior);
  const [dx, dz] = [Math.sin(at.facing), Math.cos(at.facing)];
  const spot = (gone: number, aside: number): { readonly x: number; readonly z: number } => ({
    x: at.x + dx * gone + dz * aside,
    z: at.z + dz * gone - dx * aside,
  });
  /* Not on the sill of the next door along, which would open on him. */
  const doors = interior.objects.filter(
    ({ kind, x, z }) => kind === 'door' && Math.hypot(x - at.x, z - at.z) > STEP_IN.ownDoor,
  );
  const free = (gone: number, aside: number): boolean => {
    const { x, z } = spot(gone, aside);
    if (doors.some((door) => Math.hypot(door.x - x, door.z - z) < STEP_IN.offDoors)) return false;
    return grid.walkable[Math.floor(z / grid.cell) * grid.cols + Math.floor(x / grid.cell)] === 1;
  };
  /* The furthest in that he could have walked to, near enough straight on; round a footstool, a step or more aside. */
  for (let gone = metres; gone > 0; gone -= STEP_IN.step)
    for (let off = 0; off <= aside + 1e-6; off += STEP_IN.step)
      for (const side of off === 0 ? [0] : [off, -off]) {
        if (!free(gone, side)) continue;
        const to = spot(gone, side);
        if (longOf(at, findPath(grid, at, to)) < Math.hypot(gone, side) + STEP_IN.round)
          return { ...at, ...to };
      }
  return at;
}

/** The room he has round him when he is put down, and how far off it is looked for, in metres. */
const ROOM_ROUND = { least: 0.12, step: 0.05, within: 0.8, ways: 16 } as const;

/**
 * Put down a hair's breadth from a sofa he had to feel his way out. He is a
 * few centimetres off instead, on the nearest spot with a little room every
 * way; where there is none he stays.
 */
function withRoomRound(interior: InteriorDef, at: Landing): Landing {
  const obstacles = buildObstacles(interior);
  const roomy = (x: number, z: number): boolean =>
    clearanceAt(x, z, obstacles) >= MOVEMENT.radius + ROOM_ROUND.least;
  if (roomy(at.x, at.z)) return at;
  for (let off = 1; off * ROOM_ROUND.step <= ROOM_ROUND.within; off += 1)
    for (let way = 0; way < ROOM_ROUND.ways; way += 1) {
      const turn = at.facing + (way * 2 * Math.PI) / ROOM_ROUND.ways;
      const x = at.x + Math.sin(turn) * off * ROOM_ROUND.step;
      const z = at.z + Math.cos(turn) * off * ROOM_ROUND.step;
      if (roomy(x, z) && !wallBetween(interior, at, { x, z })) return { ...at, x, z };
    }
  return at;
}

/** The door's own word on it: a little further in, and turned the way the place goes on. */
function turnedIn(at: Landing, lands: PortalDef['lands']): Landing {
  if (lands === undefined) return at;
  const { turned, further = 0 } = lands;
  return {
    x: at.x + Math.sin(at.facing) * further,
    z: at.z + Math.cos(at.facing) * further,
    facing: at.facing + (turned * Math.PI) / 180,
  };
}

/**
 * Where to stand the raccoon after crossing this portal, in the destination
 * place's own metres, with `facing` in the radians a mover reads.
 *
 * `outdoor` is the arrival a district supplies for itself: the generated
 * building knows its own doorstep, and that beats anything typed into a
 * place file. Left out, the place's declared arrival answers.
 */
export function landingFor(portal: PortalDef, outdoor?: Landing): Landing {
  if (portal.to === null) return { x: 0, z: 0, facing: 0 };
  const fallback =
    outdoor ?? doorstepFor(portal) ?? placeArrival(WORLD, placeId(...portal.to.split('/')));
  const landing = arriveThrough(mouthOf(portal), fallback);
  const interior = interiorAt(portal.to);
  if (interior === null) return landing;
  const put = turnedIn(stepIn(interior, landing, portal.kind), portal.lands);
  /* Home from out of doors, the first look is into the house. */
  const from = interiorAt(portal.from);
  const outside = from === null || interiorSetting(from.id).openAir === true;
  return withRoomRound(interior, outside ? facesIn(interior, put) : put);
}
