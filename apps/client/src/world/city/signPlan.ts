/**
 * Where the city's names go: a fascia over every rolled shopfront, and a
 * name on the kit's own shop boards. The towers' names are their tenants'
 * now (`towerSignage.ts`).
 *
 * The street's shop boards were coloured boxes with nothing on them; the
 * founder's references have a lit name over every door and logo crowns on
 * the towers (`docs/design/CITY-LEVEL.md`). Every name is from our brand
 * bible, chosen by a hash of the building's id so it is the same on every
 * device. Landmarks keep their own fronts and are left alone.
 */

import { BRANDS, NEW_BRANDS, type Brand } from '@roomate/content';
import { rotationOf, type BuildingRecord } from '@roomate/world';

export interface SignQuad {
  readonly brandId: string;
  /** Centre of the face, district metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Which way the face looks, radians about Y; 0 faces +Z. */
  readonly rotationY: number;
  readonly width: number;
  readonly height: number;
}

/** Nobody puts a petrol station or a car showroom over a high-street door. */
const NOT_ON_A_SHOP = new Set(['fuel', 'car-dealer', 'bank', 'hotel']);

function hash(text: string): number {
  let h = 2_166_136_261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

function pick(brands: readonly Brand[], key: string): Brand | undefined {
  return brands[hash(key) % Math.max(1, brands.length)];
}

const SHOP_BRANDS = NEW_BRANDS.filter((brand) => !NOT_ON_A_SHOP.has(brand.category));

/** A sign face is four times as wide as it is tall: `SIGN_FACE` in the bible. */
const ASPECT = 4;

/** The kit's shops that keep their own boards (kiosks, halls): a name on each. */
export function shopSigns(
  buildings: readonly BuildingRecord[],
  redrawn: ReadonlySet<string>,
): readonly SignQuad[] {
  const out: SignQuad[] = [];
  for (const building of buildings) {
    if (building.sign === null || building.landmarkId !== null || redrawn.has(building.id))
      continue;
    const brand = pick(SHOP_BRANDS, building.id);
    if (brand === undefined) continue;
    const height = building.floors * building.floorHeight;
    const width = Math.min(4.4, building.width * 0.72);
    const y = Math.min(height - 0.4, building.floorHeight * 1.12);
    /* Proud of the kit's own board and its lit face, so it hides both. */
    const v = building.depth / 2 + 0.27;
    const angle = rotationOf(building.facing);
    out.push({
      brandId: brand.id,
      x: building.x + v * Math.sin(angle),
      y,
      z: building.z + v * Math.cos(angle),
      rotationY: angle,
      width,
      height: width / ASPECT,
    });
  }
  return out;
}

/** The brands a set of signs needs, once each, in a stable order for the atlas. */
export function brandsOf(signs: readonly SignQuad[]): readonly Brand[] {
  const ids = [...new Set(signs.map((sign) => sign.brandId))].sort();
  return ids.flatMap((id) => BRANDS.filter((brand) => brand.id === id));
}
