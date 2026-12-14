/**
 * Where an object of the current place stands, as a point the sound engine
 * can place a voice at: the flat's own objects, or any interior's.
 */

import { FLAT_3B, HOME_UNIT, interiorAt } from '@roomate/content';
import type { Vec3 } from './engine/rules.ts';

/** Ear height of a counter-top object: a kettle, a tap, a television. */
const OBJECT_HEIGHT = 1;

export function objectPoint(place: string, objectId: string): Vec3 | null {
  const objects: readonly { readonly id: string; readonly x: number; readonly z: number }[] =
    place === HOME_UNIT ? FLAT_3B.objects : (interiorAt(place)?.objects ?? []);
  const found = objects.find((object) => object.id === objectId);
  return found === undefined ? null : { x: found.x, y: OBJECT_HEIGHT, z: found.z };
}
