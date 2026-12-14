/**
 * Where the streetlights stand, worked out from the road layout.
 *
 * A column on the furniture line (`furniture.ts`), in every other slot of
 * the street's rhythm, its arm reaching over the carriageway. Main and
 * shopping streets are lit from both kerbs; homes from alternate kerbs, so
 * the pools fall in a zigzag, as on a real residential street. A lamp never
 * stands in a keep-clear zone. Pure: tested on its own.
 */

import { STREETLIGHT, type RoadClassId } from '@roomate/content';
import { add, scale, type P2 } from './geometry2d.ts';
import { furnitureSlots } from './furniture.ts';
import type { RoadLayout } from './layout.ts';

export interface StreetlightSpot {
  readonly id: string;
  readonly classId: RoadClassId;
  /** The column's foot, on the footway. */
  readonly foot: P2;
  /** Unit vector from the column towards the road. */
  readonly toRoad: P2;
  readonly height: number;
  readonly reach: number;
  /** Where the lantern hangs: over the road, at the column's height. */
  readonly lamp: { readonly x: number; readonly y: number; readonly z: number };
}

export function streetlightSpots(
  layout: RoadLayout,
  doors: readonly P2[] = [],
): readonly StreetlightSpot[] {
  return furnitureSlots(layout, doors)
    .filter((slot) => slot.kind === 'lamp')
    .map((slot) => {
      const spec = STREETLIGHT[slot.classId];
      const head = add(slot.at, scale(slot.toRoad, spec.reach));
      return {
        id: `${slot.id}-lamp`,
        classId: slot.classId,
        foot: slot.at,
        toRoad: slot.toRoad,
        height: spec.height,
        reach: spec.reach,
        lamp: { x: head.x, y: spec.height - 0.15, z: head.z },
      };
    });
}
