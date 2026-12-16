/**
 * The blocks round Riverside Central, as the city's tower kit draws them.
 *
 * The station's neighbours used to be plain boxes wearing a grid of lit
 * windows, the look the founder turned down in the aerial. They are now
 * `CityTower`s: the street's painted facade families, a coping on every
 * roof, plant rooms, fins and masts, a lit shopfront lobby along the road,
 * and the street's skyline ring past them, hazed with distance. Where they
 * stand is unchanged: a street wall across the road with a square opposite
 * the doors, blocks either side of the forecourt and a row behind the
 * cutting, at real storey heights.
 */

import { RAIL_FILM_SHOTS, RIVERSIDE_CENTRAL, STATION_CITY } from '@roomate/content';
import { skylineRing, towerBoxes, type CityTower, type TowerBox } from '@roomate/world';
import { hash2 } from './railTextures.ts';

const F = RIVERSIDE_CENTRAL.forecourt;
const P = RIVERSIDE_CENTRAL.platforms;
const ROAD_BACK = F.depth + F.road;
const CUT_BACK = P.tracks[3] - 1.9;
/** Width of the square across the road from the doors. */
const OPPOSITE_SQUARE = 60;

export interface Block {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly storeys: number;
  /** Faces the road, so its ground floor is a lit shopfront. */
  readonly street: boolean;
}

/** The blocks round the station, in storeys. */
function blocks(): Block[] {
  const out: Block[] = [];
  /* Across the road: a continuous street wall of 5 to 12 storeys. */
  let x = -150;
  let i = 0;
  while (x < 150) {
    const w = 18 + Math.round(hash2(i, 1, 3) * 16);
    /* A square opens opposite the station's doors: the view of the hall from across the road. */
    if (Math.abs(x + w / 2) > OPPOSITE_SQUARE / 2 + w / 2) {
      out.push({
        x: x + w / 2,
        z: ROAD_BACK + 3 + 12,
        w,
        d: 24,
        storeys: 5 + Math.round(hash2(i, 2, 3) * 7),
        street: true,
      });
    }
    x += w + 1;
    i += 1;
  }
  /* West of the forecourt a block; east of it the bus station keeps its ground. */
  out.push({ x: -70, z: 4, w: 36, d: 40, storeys: 8, street: true });
  for (const side of [-1, 1]) {
    out.push({ x: side * 104, z: 8, w: 28, d: 30, storeys: 11, street: true });
  }
  /* Behind the cutting. */
  x = -150;
  i = 20;
  while (x < 150) {
    const w = 22 + Math.round(hash2(i, 1, 5) * 14);
    out.push({
      x: x + w / 2,
      z: CUT_BACK - 16,
      w,
      d: 26,
      storeys: 6 + Math.round(hash2(i, 2, 5) * 8),
      street: false,
    });
    x += w + 2;
    i += 1;
  }
  return out;
}

/** Picks one of `list` by a block's own hash. */
function pick<T>(list: readonly T[], i: number, salt: number): T {
  const at = Math.floor(hash2(i, salt, 7) * list.length) % list.length;
  /* `list` is one of STATION_CITY's non-empty lists and `at` is inside it. */
  return list[at] as T;
}

export function tower(block: Block, i: number): CityTower {
  const s = STATION_CITY.storey;
  /* A step back above the fourth storey on some, so the roofline is not one height. */
  const stepped = block.storeys > 7 && hash2(i, 31, 7) < 0.4;
  const base = {
    minX: block.x - block.w / 2,
    maxX: block.x + block.w / 2,
    minZ: block.z - block.d / 2,
    maxZ: block.z + block.d / 2,
    base: 0,
  };
  const inset = 2.5;
  const tiers = stepped
    ? [
        { ...base, top: 4 * s },
        {
          minX: base.minX + inset,
          maxX: base.maxX - inset,
          minZ: base.minZ + inset,
          maxZ: base.maxZ - inset,
          base: 4 * s + 0.6,
          top: block.storeys * s,
        },
      ]
    : [{ ...base, top: block.storeys * s }];
  return {
    id: `station-block-${i}`,
    facade: pick(STATION_CITY.facades, i, 11),
    tint: pick(STATION_CITY.tints, i, 12),
    tiers,
    crown: pick(STATION_CITY.crowns, i, 13),
    shift: Math.floor(hash2(i, 14, 7) * 8),
    near: block.street,
    storey: s,
  };
}

/** The ground plan of each block round the station: its footprint, for the pavements and lamps. */
export const STATION_BLOCK_FEET: readonly {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
}[] = blocks().map(({ x, z, w, d }) => ({ x, z, w, d }));

/** Whether a skyline tower stands clear of the film's aerial eye. */
function clearOfLens(skyline: CityTower): boolean {
  const [ex, , ez] = RAIL_FILM_SHOTS.aerial.from.eye;
  return skyline.tiers.every((tier) => {
    const x = Math.max(tier.minX, Math.min(ex, tier.maxX));
    const z = Math.max(tier.minZ, Math.min(ez, tier.maxZ));
    return Math.hypot(x - ex, z - ez) > STATION_CITY.clearOfAerialM;
  });
}

/** Every box the city kit draws round the station: its blocks and the skyline ring. */
export const STATION_CITY_BOXES: readonly TowerBox[] = [
  ...blocks().map(tower),
  ...skylineRing(STATION_CITY.bounds, STATION_CITY.skylineSeed).filter(clearOfLens),
].flatMap(towerBoxes);
