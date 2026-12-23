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
  SEED_PLACES,
  counterpartOf,
  interiorAt,
  isHomeInterior,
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
import { navGridFor } from '@roomate/sim';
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

/** How far into a public room he is put down from the door's own spot, metres, and in what steps it is tried. */
const STEP_IN = { metres: 1.2, step: 0.2, roomM2: 100 } as const;

/**
 * A door's own spot is where he stands to open it, a pace from the wall. Put
 * down there the camera behind him had no room to be in. So he comes in the
 * way he was walking until there is, as far as the floor is free.
 */
function stepIn(interior: InteriorDef, at: Landing): Landing {
  /* In a small room every step in is a step out of its middle. */
  if (interior.width * interior.depth < STEP_IN.roomM2) return at;
  const grid = navGridFor(interior);
  const free = (x: number, z: number): boolean =>
    grid.walkable[Math.floor(z / grid.cell) * grid.cols + Math.floor(x / grid.cell)] === 1;
  let gone = 0;
  for (let next: number = STEP_IN.step; next <= STEP_IN.metres + 1e-6; next += STEP_IN.step) {
    if (!free(at.x + Math.sin(at.facing) * next, at.z + Math.cos(at.facing) * next)) break;
    gone = next;
  }
  return {
    ...at,
    x: at.x + Math.sin(at.facing) * gone,
    z: at.z + Math.cos(at.facing) * gone,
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
  /* Off a street. Out of a lift he stands in a landing, which has no room to give. */
  return interior === null || portal.kind !== 'street' || isHomeInterior(interior.id)
    ? landing
    : stepIn(interior, landing);
}
