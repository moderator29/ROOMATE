/**
 * One owned thing, as something you can see.
 *
 * The same builder answers twice: a jar standing on the fridge shelf and the
 * same jar once the raccoon has picked it up are the one shape, so a thing
 * does not change into a different object the moment it leaves the shelf.
 *
 * The language is the flat's own, from apartment references 03 to 06 and the
 * props in `scene/props`: chunky, matte, flat colour, softened edges, no
 * textures anywhere. Six silhouettes cover the catalogue — a tin, a bottle, a
 * carton, a piece of produce, a pot and a folded bundle — because a shelf has
 * to read at the three-quarter camera on a phone, where a hundred unique
 * models would be a hundred unreadable smudges and a hundred draw calls.
 *
 * Which shape and which colour a thing takes is settled in
 * `packages/content/src/containers.ts` and by the item's own id, so the same
 * jar is the same jar in every session and on every client.
 */

import {
  PROPS,
  THING_COLOURS,
  THING_SIZE,
  catalogueItem,
  mealDef,
  shapeOfItem,
  type ThingShape,
} from '@roomate/content';
import { ball, box, cylinder, round, type Part } from '../props/shapes.tsx';

/** What a thing looks like: its silhouette and the size one of it takes up. */
export interface ThingLook {
  readonly shape: ThingShape;
  readonly size: readonly [number, number, number];
  readonly colour: string;
}

/**
 * A stable index into a shape's three shades, from the item's id.
 *
 * Not a random number: a tin of tomatoes is the same red every time the door
 * opens, which is what makes a shelf feel like the same shelf.
 */
function shade(itemId: string, choices: number): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < itemId.length; i += 1) {
    hash ^= itemId.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % choices;
}

/** What one of this item looks like. Anything unknown is a plain carton. */
export function lookOf(itemId: string): ThingLook {
  // A cooked pot is not in the catalogue — it was made, not bought — and it
  // is the one thing in the kitchen that should read as a bowl of dinner.
  const shape: ThingShape =
    mealDef(itemId) !== undefined
      ? 'pot'
      : shapeOfItem(itemId, catalogueItem(itemId)?.category ?? 'oddment');
  const palette = THING_COLOURS[shape];
  const colour = palette[shade(itemId, palette.length)] ?? PROPS.applianceShade;
  return { shape, size: THING_SIZE[shape], colour };
}

/**
 * The parts one thing is built from, standing on its own base.
 *
 * Y runs up from the surface it stands on, X and Z from its own middle, so a
 * caller only has to say where the base goes.
 */
export function thingParts(itemId: string): Part[] {
  const { shape, size, colour } = lookOf(itemId);
  const [w, h, d] = size;
  switch (shape) {
    case 'tin':
      return [
        cylinder(colour, [0, h / 2, 0], [w / 2, w / 2, h]),
        // A band round the middle, which is what tells a tin from a mug at
        // the distance the camera actually sees it from.
        cylinder(PROPS.paper, [0, h * 0.5, 0], [w / 2 + 0.002, w / 2 + 0.002, h * 0.34]),
      ];
    case 'bottle':
      return [
        cylinder(colour, [0, h * 0.32, 0], [w / 2, w / 2, h * 0.64]),
        cylinder(colour, [0, h * 0.74, 0], [w * 0.2, w * 0.34, h * 0.2]),
        cylinder(PROPS.applianceShade, [0, h * 0.9, 0], [w * 0.2, w * 0.2, h * 0.12]),
      ];
    case 'carton':
      return [
        round(colour, [0, h / 2, 0], [w, h, d]),
        box(PROPS.paper, [0, h * 0.55, d / 2 + 0.002], [w * 0.7, h * 0.4, 0.004]),
      ];
    case 'produce':
      return [
        ball(colour, [0, h * 0.48, 0], w * 0.46),
        // A stub of stalk, so an apple is not a billiard ball.
        cylinder(PROPS.leafDeep, [0, h * 0.95, 0], [0.006, 0.008, 0.03]),
      ];
    case 'pot':
      return [
        cylinder(colour, [0, h * 0.42, 0], [w / 2, w * 0.38, h * 0.84]),
        cylinder(PROPS.glowWarm, [0, h * 0.8, 0], [w * 0.42, w * 0.42, 0.012]),
      ];
    case 'bundle':
      return [
        round(colour, [0, h * 0.34, 0], [w, h * 0.68, d]),
        round(colour, [0, h * 0.82, 0], [w * 0.88, h * 0.4, d * 0.88]),
      ];
    case 'can':
      return [
        cylinder(colour, [0, h * 0.47, 0], [w / 2, w / 2, h * 0.86]),
        // The pale band that makes it a drink, and the bright rim and lid.
        cylinder(PROPS.paper, [0, h * 0.5, 0], [w / 2 + 0.002, w / 2 + 0.002, h * 0.22]),
        cylinder(PROPS.applianceShade, [0, h * 0.95, 0], [w * 0.42, w / 2, h * 0.1]),
      ];
    case 'phone':
      return [
        round(colour, [0, h / 2, 0], [w, h, d]),
        // The screen on its face, lit a little.
        box(PROPS.glowWarm, [0, h / 2, d / 2 + 0.001], [w * 0.86, h * 0.88, 0.002]),
      ];
  }
}
