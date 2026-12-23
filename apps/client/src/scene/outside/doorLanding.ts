/**
 * What stands behind a home's front door: the landing it opens onto.
 *
 * A home on an upper floor stood straight in the open, so its front door
 * swung back on the building over the road. This is the first two metres of
 * the landing as they are seen through the doorway: floor, walls, the lamp,
 * and the neighbour's door across from ours. The landing itself is its own
 * place (`building/number-14.ts`), mounted when he goes through.
 *
 * Only behind a wall that is drawn full height: in front of the room it
 * would stand between the player and his raccoon (`surround.ts`).
 */

import { PALETTE, PORTALS, interiorAt, interiorSetting, type InteriorDef } from '@roomate/content';
import { box, cylinder, type Part, type Vec3 } from '../props/shapes.tsx';
import type { PlanBounds } from '../surround.ts';

/** How near a wall a door object hangs in it, metres. */
const IN_WALL_M = 0.4;
/** The slice of landing: how far back it goes, how wide and how high it is, metres. */
const SLICE = { deep: 1.9, wide: 2.6, high: 2.5, wall: 0.08, gap: 0.12 } as const;
const COLOURS = {
  wall: '#d8cbb4',
  dado: '#4f6a5e',
  floor: '#b9ab98',
  leaf: '#33463f',
  mat: '#8a5a3a',
  lamp: '#ffd9a0',
} as const;

export interface DoorOut {
  /** The middle of the doorway on the floor. */
  readonly x: number;
  readonly z: number;
  /** Which way out of the home it leads. */
  readonly out: 'west' | 'north';
}

/** A place with a roof of its own building over it: a close or a street has none. */
function isIndoors(place: string): boolean {
  const there = interiorAt(place);
  return there !== null && interiorSetting(there.id).openAir !== true;
}

/** A home's doors onto a landing indoors, in the walls that are drawn behind the room. */
export function doorsOut(interior: InteriorDef, bounds: PlanBounds): readonly DoorOut[] {
  return interior.objects.flatMap((object): DoorOut[] => {
    if (object.kind !== 'door') return [];
    /* By its id: a set with a thing taken out of it is still that home. */
    const leads = PORTALS.some(
      ({ objectId, from, to }) =>
        objectId === object.id &&
        to !== null &&
        interiorAt(from)?.id === interior.id &&
        isIndoors(to),
    );
    if (!leads) return [];
    if (object.x - bounds.minX < IN_WALL_M) return [{ x: bounds.minX, z: object.z, out: 'west' }];
    if (object.z - bounds.minZ < IN_WALL_M) return [{ x: object.x, z: bounds.minZ, out: 'north' }];
    return [];
  });
}

/** The landing behind one door. */
export function landingParts({ x, z, out }: DoorOut): Part[] {
  const { deep, wide, high, wall, gap } = SLICE;
  /* `back` metres out of the door, `along` the wall it hangs in. */
  const at = (back: number, y: number, along: number): Vec3 =>
    out === 'west' ? [x - back, y, z + along] : [x + along, y, z - back];
  const size = (back: number, y: number, along: number): Vec3 =>
    out === 'west' ? [back, y, along] : [along, y, back];
  const mid = gap + deep / 2;
  return [
    box(COLOURS.floor, at(mid, -0.03, 0), size(deep, 0.06, wide)),
    box(PALETTE.trimWhite, at(mid, high, 0), size(deep, wall, wide)),
    box(COLOURS.wall, at(gap + deep, high / 2, 0), size(wall, high, wide)),
    box(COLOURS.dado, at(gap + deep - wall / 2, 0.5, 0), size(0.02, 1, wide)),
    ...[-1, 1].flatMap((side) => [
      box(COLOURS.wall, at(mid, high / 2, (side * wide) / 2), size(deep, high, wall)),
      box(COLOURS.dado, at(mid, 0.5, side * (wide / 2 - wall / 2 - 0.01)), size(deep, 1, 0.02)),
    ]),
    /* The door across the landing, its frame, its mat and its plate. */
    box(PALETTE.trimWhite, at(gap + deep - wall, 1.06, 0), size(0.04, 2.14, 1.06)),
    box(COLOURS.leaf, at(gap + deep - wall - 0.02, 1.02, 0), size(0.05, 2.04, 0.9)),
    box(COLOURS.lamp, at(gap + deep - wall - 0.05, 1.5, 0), size(0.01, 0.08, 0.14)),
    box(COLOURS.mat, at(gap + deep - 0.36, 0.01, 0), size(0.42, 0.02, 0.74)),
    /* A lamp beside it, lit day and night as a stairwell's is. */
    cylinder(COLOURS.lamp, at(gap + deep - 0.12, 1.86, 0.78), [0.07, 0.09, 0.2], {
      surface: 'glow',
    }),
  ];
}
