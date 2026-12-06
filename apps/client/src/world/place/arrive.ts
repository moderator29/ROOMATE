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

/** Built once. The world is data and it never changes while the tab is open. */
export const WORLD = worldGraphFrom(SEED_PLACES);

/** Every place the game can actually draw an interior for. */
export const WALKABLE: readonly string[] = Object.keys(INTERIORS);

function mouthOf(portal: PortalDef): Mouth | null {
  const back = counterpartOf(portal);
  if (back === null) return null;
  const interior = interiorAt(back.from);
  const object = interior?.objects.find((candidate) => candidate.id === back.objectId);
  const at = object?.interactAt;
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
  const fallback = outdoor ?? placeArrival(WORLD, placeId(...portal.to.split('/')));
  return arriveThrough(mouthOf(portal), fallback);
}
