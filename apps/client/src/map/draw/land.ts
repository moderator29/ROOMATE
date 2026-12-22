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

/** Where scenery may lie: the city and a good way past it, so no pan finds the end of it. */
const COUNTRY = { minX: -1500, maxX: 1850, minZ: -1500, maxZ: 1300 } as const;

/** A box turned round its own middle. */
function turned(
  x: number,
  z: number,
  width: number,
  depth: number,
  angle: number,
  at: { readonly x: number; readonly z: number },
): readonly CityPoint[] {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return roundedBox(boxOf(x, z, width, depth), 3).map((point) => ({
    x: at.x + point.x * cos - point.z * sin,
    z: at.z + point.x * sin + point.z * cos,
  }));
}

/**
 * The country round the city: rises, farms and woods. Scenery, with no name
 * and no pin. Farms are strips of two crops side by side; the woods thicken
 * away from the city, so it sits in a clearing.
 */
export function countryside(
  clear: (x: number, z: number, margin: number) => boolean,
): readonly DrawnArea[] {
  const roll = rollFrom('riverside-country');
  const out: DrawnArea[] = [];
  const taken: { x: number; z: number; reach: number }[] = [];
  const add = (kind: DrawnArea['kind'], ring: readonly CityPoint[]): void => {
    out.push({
      id: `country-${String(out.length)}`,
      kind,
      ring,
      state: 'scenery',
      district: null,
    });
  };
  const spot = (): CityPoint => ({
    x: COUNTRY.minX + roll() * (COUNTRY.maxX - COUNTRY.minX),
    z: COUNTRY.minZ + roll() * (COUNTRY.maxZ - COUNTRY.minZ),
  });
  const claim = (at: CityPoint, reach: number): boolean => {
    if (!clear(at.x, at.z, reach)) return false;
    if (taken.some((other) => Math.hypot(other.x - at.x, other.z - at.z) < other.reach + reach))
      return false;
    taken.push({ ...at, reach });
    return true;
  };
  for (let k = 0; k < 46; k += 1) {
    const at = spot();
    add('hill', blob(at.x, at.z, 90 + roll() * 150, 60 + roll() * 90, 0.3, roll));
  }
  for (let k = 0; k < 1100; k += 1) {
    const at = spot();
    const farm = k % 4 === 0;
    /* Copses near the city, real woods out past it. */
    const away = Math.min(1, Math.max(0, (Math.hypot(at.x - 40, at.z + 120) - 560) / 700));
    const size = (0.45 + roll() * 0.75) * (1 + away * 0.9);
    if (!claim(at, farm ? 80 : 50 * size)) continue;
    if (!farm) {
      add('wood', blob(at.x, at.z, 74 * size, 54 * size, 0.44, roll));
      continue;
    }
    const angle = (roll() - 0.5) * 0.9;
    const strips = 3 + Math.floor(roll() * 2);
    const wide = 132 / strips;
    for (let i = 0; i < strips; i += 1)
      add(
        i % 2 === 0 ? 'field' : 'crop',
        turned((i - (strips - 1) / 2) * wide, 0, wide - 1.6, 84 + roll() * 22, angle, at),
      );
  }
  return out;
}
