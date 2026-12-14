/**
 * A generated district, planted: the seam between Lane 2's layout and the
 * planting library.
 *
 * The layout still decides *where* the street furniture goes (its
 * `dressing` list rolls trees and planters per 100 m of pavement, keeps them
 * off crossings, corners and hand-dressed fronts). This decides *what*
 * grows there: a species from the district's climate band, grown to its own
 * size, fitted to the walls beside it, and dropped if it would stand in the
 * road, on a door or inside a building. The kit no longer draws a tree.
 */

import {
  BUILD_SCALE,
  SQUARE_SURFACE_Y,
  STREET_PLANTER,
  squareObjects,
  type ClimateBand,
} from '@roomate/content';
import { districtCrossings } from '../district/kit.js';
import type { Bounds, DistrictLayout } from '../district/types.js';
import { chooseSpecies, fitCrown, grow, hedgeAlong, scatterIn } from './rules.js';
import { clearOf, distanceToBounds } from './keepout.js';
import type { Keepouts, LawnRecord, PlantRecord } from './types.js';

export interface DistrictPlanting {
  readonly plants: readonly PlantRecord[];
  readonly lawns: readonly LawnRecord[];
}

/** The carriageways, the buildings, the doors and the crossings of a district. */
export function keepoutsOf(layout: DistrictLayout): Keepouts {
  const kerb = layout.def.grid.pavement;
  const roads: Bounds[] = layout.streets.map((street) => {
    const half = street.width / 2 - kerb;
    return street.axis === 'x'
      ? {
          minX: Math.min(street.from.x, street.to.x),
          maxX: Math.max(street.from.x, street.to.x),
          minZ: street.from.z - half,
          maxZ: street.from.z + half,
        }
      : {
          minX: street.from.x - half,
          maxX: street.from.x + half,
          minZ: Math.min(street.from.z, street.to.z),
          maxZ: Math.max(street.from.z, street.to.z),
        };
  });
  /* A crossing's ladder, and the dropped kerb either side of it: a pace into
     the pavement, where people step off. The rest of the pavement corner is
     still planted, as the references' corners are. */
  const step = 0.6;
  const openings: Bounds[] = districtCrossings(layout).map((crossing) => {
    const halfSpan = crossing.span / 2 + step;
    const halfDepth = crossing.depth / 2 + step;
    return crossing.axis === 'x'
      ? {
          minX: crossing.x - halfDepth,
          maxX: crossing.x + halfDepth,
          minZ: crossing.z - halfSpan,
          maxZ: crossing.z + halfSpan,
        }
      : {
          minX: crossing.x - halfSpan,
          maxX: crossing.x + halfSpan,
          minZ: crossing.z - halfDepth,
          maxZ: crossing.z + halfDepth,
        };
  });
  return {
    roads,
    footprints: layout.obstacles.boxes,
    doors: layout.buildings.map((building) => building.entrance),
    openings,
  };
}

/** How far a street tree may slide along its kerb to find a clear pit, in metres. */
const SLIDES = [0, 1.5, -1.5, 3, -3, 4.5, -4.5] as const;
/** No two street trees closer than this after sliding. */
const MIN_TREE_GAP = 5;

/** The direction a kerb runs at a point: along the nearest carriageway. */
function kerbAxis(
  point: { readonly x: number; readonly z: number },
  keepouts: Keepouts,
): { x: number; z: number } {
  let best: Bounds | null = null;
  let distance = Infinity;
  for (const road of keepouts.roads) {
    const d = distanceToBounds(point, road);
    if (d < distance) {
      distance = d;
      best = road;
    }
  }
  if (best === null) return { x: 1, z: 0 };
  return best.maxX - best.minX >= best.maxZ - best.minZ ? { x: 1, z: 0 } : { x: 0, z: 1 };
}

/** How far in from a block's edge its courtyard hedge runs. */
const COURTYARD_INSET = 7;

/**
 * Every plant in a district: the street trees and planters the layout
 * rolled, its courtyards' trees, and a clipped hedge and a bed round each
 * courtyard.
 */
export function districtPlanting(layout: DistrictLayout, band: ClimateBand): DistrictPlanting {
  const keepouts = keepoutsOf(layout);
  const plants: PlantRecord[] = [];
  const soil = STREET_PLANTER.height * BUILD_SCALE;

  for (const item of layout.dressing) {
    if (item.kind === 'tree') {
      const yard = item.id.includes('-tree-yard');
      const setting = yard ? 'park' : 'street';
      /* A courtyard is tight between the backs of buildings: when the
         species the palette picked cannot fit, a slim young tree may. */
      const picks = [
        chooseSpecies(band, setting, item.id, ['broadleaf', 'conifer']),
        chooseSpecies(band, 'front-garden', `${item.id}:slim`, ['broadleaf', 'conifer']),
      ];
      /* A street tree that lands on a door or a crossing slides along its
         kerb to the nearest clear pit rather than being lost: a shop street
         has a door every few metres, and the founder asked for canopy. */
      const along = kerbAxis(item, keepouts);
      const slides = yard ? [0] : SLIDES;
      let placed = false;
      for (const slide of slides) {
        if (placed) break;
        const at = { x: item.x + along.x * slide, z: item.z + along.z * slide };
        if (
          plants.some(
            (p) => p.container === 'pit' && Math.hypot(p.x - at.x, p.z - at.z) < MIN_TREE_GAP,
          )
        ) {
          continue;
        }
        for (const species of picks) {
          if (species === null) continue;
          const fitted = fitCrown(
            grow(item.id, species, at, yard ? {} : { container: 'pit' }),
            keepouts,
          );
          if (fitted !== null && clearOf(fitted, keepouts)) {
            plants.push(fitted);
            placed = true;
            break;
          }
        }
      }
    } else if (item.kind === 'planter') {
      const species = chooseSpecies(band, 'plaza', item.id, ['palm', 'shrub', 'tropical']);
      if (species === null) continue;
      const planted = grow(item.id, species, item, { container: 'planter', soil });
      if (clearOf(planted, keepouts)) plants.push(planted);
    }
  }

  for (const block of layout.blocks) {
    if (block.id === layout.square?.blockId) continue;
    const yard: Bounds = {
      minX: block.x + COURTYARD_INSET,
      maxX: block.x + block.width - COURTYARD_INSET,
      minZ: block.z + COURTYARD_INSET,
      maxZ: block.z + block.depth - COURTYARD_INSET,
    };
    if (yard.maxX - yard.minX < 4 || yard.maxZ - yard.minZ < 4) continue;
    const context = { band, setting: 'estate' as const, keepouts };
    const corners = [
      { x: yard.minX, z: yard.minZ },
      { x: yard.maxX, z: yard.minZ },
      { x: yard.maxX, z: yard.maxZ },
      { x: yard.minX, z: yard.maxZ },
    ] as const;
    for (let side = 0; side < 4; side += 1) {
      const from = corners[side];
      const to = corners[(side + 1) % 4];
      if (from === undefined || to === undefined) continue;
      /* A gap in the middle of each side: the way into the courtyard. */
      const mid = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
      const gapX = (to.x - from.x) * 0.08;
      const gapZ = (to.z - from.z) * 0.08;
      plants.push(
        ...hedgeAlong({ ...context, id: `${block.id}-hedge${side}a` }, from, {
          x: mid.x - gapX,
          z: mid.z - gapZ,
        }),
        ...hedgeAlong(
          { ...context, id: `${block.id}-hedge${side}b` },
          { x: mid.x + gapX, z: mid.z + gapZ },
          to,
        ),
      );
    }
    plants.push(
      ...scatterIn({ ...context, id: `${block.id}-bed`, setting: 'verge' }, yard, {
        density: 0.05,
        minGap: 1.2,
        forms: ['shrub', 'grass', 'flowers'],
      }),
    );
  }
  plants.push(...squarePlanting(layout, band));
  return { plants, lawns: [] };
}

/**
 * The square's trees: the hand-laid `park-tree` points of
 * `content/city/square.ts`, grown as park species on the raised paving.
 * The square stays laid out by hand; only what grows there is the
 * library's, so its crowns are trees, not blobs.
 */
export function squarePlanting(layout: DistrictLayout, band: ClimateBand): readonly PlantRecord[] {
  if (layout.square === null) return [];
  return squareObjects(layout.square)
    .filter((object) => object.kind === 'park-tree')
    .flatMap((object) => {
      const species = chooseSpecies(band, 'park', object.id, ['broadleaf', 'conifer']);
      return species === null
        ? []
        : [grow(object.id, species, { x: object.x, z: object.z, y: SQUARE_SURFACE_Y })];
    });
}
