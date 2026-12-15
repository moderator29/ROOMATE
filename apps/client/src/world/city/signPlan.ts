/**
 * Where the city's names go: a fascia over every rolled shopfront, and a
 * name near the top of every downtown tower.
 *
 * The street's shop boards were coloured boxes with nothing on them; the
 * founder's references have a lit name over every door and logo crowns on
 * the towers (`docs/design/CITY-LEVEL.md`). Every name is from our brand
 * bible, chosen by a hash of the building's id so it is the same on every
 * device. Landmarks keep their own fronts and are left alone.
 */

import { NEW_BRANDS, type Brand } from '@roomate/content';
import { rotationOf, type BuildingRecord, type CityTower, type Fascia } from '@roomate/world';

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

/** Brands that put their names on a tower rather than over a shop door. */
const CROWN_CATEGORIES = new Set([
  'bank',
  'hotel',
  'tech',
  'electronics',
  'cinema',
  'gym',
  'travel',
  'fashion',
  'club',
  'lounge',
]);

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
const CROWN_BRANDS = NEW_BRANDS.filter((brand) => CROWN_CATEGORIES.has(brand.category));

/** A sign face is four times as wide as it is tall: `SIGN_FACE` in the bible. */
const ASPECT = 4;

/** The tallest a fascia sign stands, metres: the band over the shop glass. */
const FASCIA_HEIGHT = 0.8;

/**
 * A name over every shop on the street wall, centred on its fascia band;
 * the kit's own boards are not drawn on those buildings any more.
 */
export function fasciaSigns(fascias: readonly Fascia[]): readonly SignQuad[] {
  const out: SignQuad[] = [];
  for (const fascia of fascias) {
    const brand = pick(SHOP_BRANDS, fascia.buildingId);
    if (brand === undefined) continue;
    const width = Math.min(FASCIA_HEIGHT * ASPECT, fascia.span);
    out.push({
      brandId: brand.id,
      x: fascia.x,
      y: fascia.y,
      z: fascia.z,
      rotationY: fascia.rotationY,
      width,
      height: width / ASPECT,
    });
  }
  return out;
}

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

export function crownSigns(towers: readonly CityTower[]): readonly SignQuad[] {
  const out: SignQuad[] = [];
  for (const tower of towers) {
    if (!tower.near) continue;
    const top = tower.tiers[tower.tiers.length - 1];
    if (top === undefined) continue;
    const brand = pick(CROWN_BRANDS.length > 0 ? CROWN_BRANDS : NEW_BRANDS, tower.id);
    if (brand === undefined) continue;
    const cx = (top.minX + top.maxX) / 2;
    const cz = (top.minZ + top.maxZ) / 2;
    const alongX = top.maxX - top.minX;
    const alongZ = top.maxZ - top.minZ;
    const faces = [
      { rotationY: 0, x: cx, z: top.maxZ + 0.15, span: alongX },
      { rotationY: Math.PI, x: cx, z: top.minZ - 0.15, span: alongX },
      { rotationY: Math.PI / 2, x: top.maxX + 0.15, z: cz, span: alongZ },
      { rotationY: -Math.PI / 2, x: top.minX - 0.15, z: cz, span: alongZ },
    ];
    for (const face of faces) {
      const width = Math.min(16, face.span * 0.62);
      const height = width / ASPECT;
      out.push({
        brandId: brand.id,
        x: face.x,
        y: top.top - 2.4 - height / 2,
        z: face.z,
        rotationY: face.rotationY,
        width,
        height,
      });
    }
  }
  return out;
}

/** The brands a set of signs needs, once each, in a stable order for the atlas. */
export function brandsOf(signs: readonly SignQuad[]): readonly Brand[] {
  const ids = [...new Set(signs.map((sign) => sign.brandId))].sort();
  return ids.flatMap((id) => NEW_BRANDS.filter((brand) => brand.id === id));
}
