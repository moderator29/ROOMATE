/**
 * Water, banks and wharves, from the city's own river (`city/river.ts` in
 * content), and the country round the city.
 */

import { RIVER_LINE } from '@roomate/content';
import { REGISTRY } from '../registry.ts';
import { blob, boxOf, ribbon, rollFrom, roundedBox } from './shapes.ts';
import type { CityPoint, DrawnArea } from './types.ts';

export const WATERS: readonly DrawnArea[] = [
  {
    id: 'river',
    kind: 'water',
    ring: ribbon(RIVER_LINE, (k) => RIVER_LINE[k]?.width ?? 0),
    state: 'open',
    district: null,
  },
];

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
    ring: roundedBox(boxOf(382, 424, 40, 26), 6),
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
  built: (x: number, z: number) => number,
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
    /* Nothing grows wild where the city still is. */
    if (built(at.x, at.z) > 0.06) continue;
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
