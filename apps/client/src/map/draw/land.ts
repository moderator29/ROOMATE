/**
 * Water, banks and wharves, from the city plan's own river.
 *
 * Two bodies of water, both the world's. The river is `RIVER`, the course
 * every landing stands on. The quay basin is the water Tower Quay is built
 * beside (`QUAY_PLAN.river`): in 3D it lies along the district's north edge,
 * so the map draws it there and joins it to the river past the last tower.
 */

import { QUAY_PLAN, RIVER, districtPlot } from '@roomate/content';
import { REGISTRY } from '../registry.ts';
import { blob, boxOf, ribbon, rollFrom, roundedBox, smoothLine } from './shapes.ts';
import type { CityPoint, DrawnArea } from './types.ts';

export const RIVER_LINE: readonly CityPoint[] = smoothLine(RIVER.course, 16);
export const RIVER_WIDTH = RIVER.widthM;

const QUAY = districtPlot('tower-quay')?.centre ?? { x: 450, z: 60 };
const BASIN_TOP = QUAY.z + QUAY_PLAN.river.toZ;
const BASIN_FOOT = QUAY.z + QUAY_PLAN.quay.edgeZ;
const BASIN_WEST = QUAY.x + QUAY_PLAN.bounds.minX;
/** The channel that joins the basin to the river, just past the quay's east end. */
const CHANNEL = { x: QUAY.x + QUAY_PLAN.bounds.maxX + 34, width: 44 } as const;
const RIVER_MEETS = { x: CHANNEL.x - 4, z: 178 } as const;

/** The basin and its channel, one shape with round corners. */
const BASIN: readonly CityPoint[] = [
  { x: BASIN_WEST + 14, z: BASIN_TOP },
  { x: CHANNEL.x + CHANNEL.width / 2 - 24, z: BASIN_TOP },
  { x: CHANNEL.x + CHANNEL.width / 2, z: BASIN_TOP + 24 },
  { x: CHANNEL.x + CHANNEL.width / 2, z: RIVER_MEETS.z },
  { x: CHANNEL.x - CHANNEL.width / 2, z: RIVER_MEETS.z + 12 },
  { x: CHANNEL.x - CHANNEL.width / 2, z: BASIN_FOOT + 10 },
  { x: CHANNEL.x - CHANNEL.width / 2 - 10, z: BASIN_FOOT },
  { x: BASIN_WEST + 14, z: BASIN_FOOT },
  { x: BASIN_WEST, z: BASIN_FOOT - 14 },
  { x: BASIN_WEST, z: BASIN_TOP + 14 },
];

/** The harbour: the river opened out in front of the pier and the station. */
const HARBOUR = roundedBox({ minX: 296, maxX: 446, minZ: 392, maxZ: 474 }, 34);

export const WATERS: readonly DrawnArea[] = [
  {
    id: 'river',
    kind: 'water',
    ring: ribbon(RIVER_LINE, RIVER_WIDTH),
    state: 'open',
    district: null,
  },
  { id: 'quay-basin', kind: 'water', ring: BASIN, state: 'open', district: 'tower-quay' },
  { id: 'harbour', kind: 'water', ring: HARBOUR, state: 'planned', district: 'waterfront' },
];

/** Whether a city point is on the water, within a margin of metres. */
export function onWater(x: number, z: number, margin = 0): boolean {
  if (x > BASIN_WEST - margin && x < CHANNEL.x + CHANNEL.width / 2 + margin) {
    if (z > BASIN_TOP - margin && z < BASIN_FOOT + margin) return true;
    if (Math.abs(x - CHANNEL.x) < CHANNEL.width / 2 + margin && z > BASIN_TOP && z < RIVER_MEETS.z)
      return true;
  }
  if (x > 296 - margin && x < 446 + margin && z > 392 - margin && z < 474 + margin) return true;
  for (const point of RIVER_LINE) {
    if (Math.hypot(point.x - x, point.z - z) < RIVER_WIDTH / 2 + margin) return true;
  }
  return false;
}

/** Glasswharf stands on its own deck over the river, which is how it got the name. */
const WHARF_PLACE = REGISTRY.places.get('mainland/riverside/glasswharf');
const WHARF_AT = WHARF_PLACE?.position ?? { x: 460, z: 380 };

export const DECKS: readonly DrawnArea[] = [
  {
    id: 'glasswharf-deck',
    kind: 'wharf',
    ring: roundedBox(
      {
        minX: WHARF_AT.x - 36,
        maxX: WHARF_AT.x + 134,
        minZ: WHARF_AT.z - 28,
        maxZ: WHARF_AT.z + 34,
      },
      10,
    ),
    state: 'open',
    district: 'glasswharf',
  },
  {
    id: 'harbour-deck',
    kind: 'wharf',
    ring: roundedBox(boxOf(380, 420, 46, 30), 6),
    state: 'planned',
    district: 'waterfront',
  },
  {
    id: 'harbour-pier-deck',
    kind: 'wharf',
    ring: roundedBox(boxOf(402, 470, 16, 44), 3),
    state: 'planned',
    district: 'waterfront',
  },
];

/** Woods and fields outside every district: scenery, with no name and no pin. */
export function countryside(
  clear: (x: number, z: number, margin: number) => boolean,
): readonly DrawnArea[] {
  const roll = rollFrom('riverside-country');
  const out: DrawnArea[] = [];
  const extent = { minX: -1500, maxX: 1800, minZ: -1500, maxZ: 1300 };
  for (let k = 0; k < 420 && out.length < 120; k += 1) {
    const x = extent.minX + roll() * (extent.maxX - extent.minX);
    const z = extent.minZ + roll() * (extent.maxZ - extent.minZ);
    const wood = roll() < 0.52;
    const rx = 45 + roll() * 70;
    const rz = 34 + roll() * 46;
    const ring = blob(x, z, rx, rz, wood ? 0.36 : 0.16, roll);
    const reach = Math.max(rx, rz) * 1.15;
    if (!clear(x, z, reach)) continue;
    const near = out.some((other) => {
      const at = other.ring[0];
      return at !== undefined && Math.hypot(at.x - x - rx, at.z - z) < reach * 1.5;
    });
    if (near) continue;
    out.push({
      id: `country-${String(out.length)}`,
      kind: wood ? 'wood' : 'field',
      ring,
      state: 'scenery',
      district: null,
    });
  }
  return out;
}
