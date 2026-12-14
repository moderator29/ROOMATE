/**
 * The Overnight roof's planting, from Lane 28's library.
 *
 * Every planted bed on the roof is a stone kerb in the interior data
 * (`planter-bed`, solid, so nobody walks through it); what grows in it is
 * `plantSlot` (`packages/world/src/landscape`), on the soil at the kerb's
 * height: a mixed bed of grasses, flowers and shrubs in a long kerb, a tree
 * in a square one. The lifts, the fire stair, the bar and the cabins'
 * doorways are keepouts, so nothing grows across a way in or out.
 */

import {
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOF_INTERIOR,
  type ClimateBand,
  type InteriorObjectDef,
} from '@roomate/content';
import { plantSlot, type Keepouts, type PlantRecord } from '@roomate/world';

/** Riverside is temperate (`LANDSCAPE.md`). */
const BAND: ClimateBand = 'temperate';

/** A square kerb this small holds a tree; anything longer is a bed. */
const TREE_KERB = 1.0;

/** Every way in or out of the roof, kept clear of leaves. */
function keepouts(objects: readonly InteriorObjectDef[]): Keepouts {
  return {
    roads: [],
    footprints: [],
    doors: objects.flatMap((object) =>
      object.interactAt === undefined ? [] : [{ x: object.interactAt.x, z: object.interactAt.z }],
    ),
    openings: [],
  };
}

/** The roof's planting: one call per kerb, in the interior's own metres. */
export function roofPlanting(): readonly PlantRecord[] {
  const objects = OVERNIGHT_ROOF_INTERIOR.objects;
  const clear = keepouts(objects);
  return objects
    .filter((object) => object.kind === 'planter-bed')
    .flatMap((kerb) => {
      const turned = Math.round(kerb.rotation / 90) % 2 !== 0;
      const width = turned ? kerb.depth : kerb.width;
      const depth = turned ? kerb.width : kerb.depth;
      const tree = Math.max(width, depth) <= TREE_KERB;
      const slot = {
        id: `${OVERNIGHT_ROOF}/${kerb.id}`,
        x: kerb.x,
        z: kerb.z,
        y: kerb.height,
        /* Inside the kerb, not over it. */
        width: Math.max(0.3, width - 0.15),
        depth: Math.max(0.3, depth - 0.15),
      };
      return plantSlot(tree ? 'tree-pit' : 'bed', slot, BAND, clear).plants;
    });
}
