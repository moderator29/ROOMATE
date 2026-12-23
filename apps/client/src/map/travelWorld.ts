/**
 * The world, as travel needs to read it: what is reachable and where a
 * journey puts the player down.
 *
 * What a journey costs and how long it takes is `./ways.ts`, the one source
 * the map and the Go sheet both read. The rules of a journey and the landing
 * it ends at are `packages/sim`'s `travel/`; this is the wiring between them
 * and the one place that knows which places the renderer can actually mount.
 */

import {
  INTERIORS,
  SEED_DISTRICT,
  THE_GREEN,
  TOWER_QUAY,
  TRAVEL_LANDING,
  hostOf,
  interiorAt,
} from '@roomate/content';
import { travelTarget, type PlaceFacts, type TravelTarget } from '@roomate/sim';
import { ancestryOf, clearLanding, radiansFromDegrees, type PlaceNode } from '@roomate/world';
import { marketRowObstacles } from '../world/marketRowSolid.ts';
import { WORLD } from '../world/place/arrive.ts';
import { asPlaceId } from './mapSource.ts';
import { DOORS, REGISTRY } from './registry.ts';

/**
 * Every place the game can put a player in: the interiors that are built,
 * and the street itself. A place that is not one of these is still a real
 * destination — you arrive at its door, on the street outside.
 */
export const DRAWABLE: readonly string[] = [
  ...Object.keys(INTERIORS),
  SEED_DISTRICT,
  ...(REGISTRY.places.get(TOWER_QUAY)?.status === 'open' ? [TOWER_QUAY] : []),
  THE_GREEN,
];

/**
 * The doorstep of every building the street generator placed, in district
 * metres: the same doors the destination registry measures distances to
 * (`@roomate/world` `districtDoors`), so a journey ends where the map said.
 */
const DOORSTEPS = DOORS;

const FACTS: PlaceFacts = {
  offsetOf: (id) => {
    const node = nodeOf(id);
    return node === null ? null : { x: node.position.x, z: node.position.z };
  },
  arrivalOf: (id) => {
    const node = nodeOf(id);
    return node === null ? null : node.arrival;
  },
  isDrawable: (id) => DRAWABLE.includes(id),
};

export function nodeOf(id: string): PlaceNode | null {
  const placeId = asPlaceId(id);
  if (placeId === null) return null;
  return WORLD.nodes.get(placeId) ?? null;
}

/**
 * Where travelling to this place leaves the player.
 *
 * A place with an interior is entered. A place without one — the market hall
 * today — leaves the player on its doorstep, which is a real arrival in the
 * world and not a screen that closes on nothing. Null means the world data
 * cannot place it at all, and such a place is never offered.
 */
export function targetFor(to: string): TravelTarget | null {
  const doorstep = DOORSTEPS.get(to);
  if (doorstep !== undefined && !DRAWABLE.includes(to)) {
    return { place: SEED_DISTRICT, landing: doorstep, inside: false };
  }
  const id = asPlaceId(to);
  if (id === null) return null;
  /* Somebody lives there: the journey ends on the step, and he knocks. */
  const door = hostOf(to)?.door;
  const step =
    door === undefined
      ? undefined
      : interiorAt(door.place)?.objects.find((object) => object.id === door.objectId)?.interactAt;
  if (door !== undefined && step !== undefined) {
    const landing = { x: step.x, z: step.z, facing: radiansFromDegrees(step.facing) };
    return { place: door.place, landing, inside: false };
  }
  const target = travelTarget([...ancestryOf(id)], FACTS);
  if (target === null || target.place !== SEED_DISTRICT) return target;
  /*
   * A block's arrival is written in the world graph, and the building on
   * that spot was put there by the street generator, which never read it.
   * Blocks D, G and H landed inside a building, with the camera inside its
   * walls. The street is the one place with obstacles to stand clear of.
   */
  const standing = clearLanding(target.landing, marketRowObstacles(), TRAVEL_LANDING);
  if (standing === null) return null;
  return { ...target, landing: { ...target.landing, x: standing.x, z: standing.z } };
}

/** Whether a place can be travelled to at all: open, and placeable. */
export function reachable(to: string): boolean {
  const node = nodeOf(to);
  if (node === null || node.status !== 'open') return false;
  if (REGISTRY.places.get(to)?.status === 'listed') return false;
  return targetFor(to) !== null;
}
