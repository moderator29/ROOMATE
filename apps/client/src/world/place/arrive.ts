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
  type InteriorObjectDef,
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

/** The door, stair or lift at the far end that leads back. */
function objectAt(portal: PortalDef): InteriorObjectDef | undefined {
  const back = counterpartOf(portal);
  if (back === null) return undefined;
  return interiorAt(back.from)?.objects.find((candidate) => candidate.id === back.objectId);
}

function mouthOf(portal: PortalDef): Mouth | null {
  const at = objectAt(portal)?.interactAt;
  if (at === undefined) return null;
  return { x: at.x, z: at.z, facing: at.facing };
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
  const lands = objectAt(portal)?.landAt;
  if (lands !== undefined)
    return { x: lands.x, z: lands.z, facing: (lands.facing * Math.PI) / 180 };
  const fallback =
    outdoor ?? doorstepFor(portal) ?? placeArrival(WORLD, placeId(...portal.to.split('/')));
  return arriveThrough(mouthOf(portal), fallback);
}
