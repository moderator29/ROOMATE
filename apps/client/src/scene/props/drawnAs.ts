/**
 * How a thing in a room is drawn: from its approved model, or from parts.
 *
 * The room and every picture of a thing in it ask here, so a card never
 * shows a fridge the flat has not got.
 */

import {
  BREEZE,
  DEVICE_OF_KIND,
  furnitureModelFor,
  type FurnitureModel,
  type InteriorObjectDef,
} from '@roomate/content';
import type { Part } from './shapes.tsx';

/**
 * Only a prop a player can act on keeps its moving parts out of the merge.
 * A bedside lamp nobody can switch on is a mesh like any other.
 */
export function isAnimatable(object: InteriorObjectDef): boolean {
  return (
    (object.verbs?.length ?? 0) > 0 ||
    DEVICE_OF_KIND[object.kind] !== undefined ||
    (BREEZE.swaying as readonly string[]).includes(object.id)
  );
}

/**
 * The approved model it is drawn from, or undefined where it stays built:
 * no model yet, or something animates a named part of it (a fan's blades, a
 * lamp's light) and the model does not carry the same names.
 */
export function modelInRoom(
  object: InteriorObjectDef,
  built: readonly Part[],
): FurnitureModel | undefined {
  if (isAnimatable(object) && built.some((part) => part.node)) return undefined;
  return furnitureModelFor(object);
}
