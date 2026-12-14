/**
 * Fitting out a let unit by its brand's category: what stands on the floor
 * and the walls, in the brand's colours, inside the unit's contract
 * (`unitContract`): rails and folded tables in a fashion shop, demo tables
 * and a screen wall in electronics, gondolas of goods in a pharmacy, a
 * counter, a menu wall and a few tables in a cafe, chairs and mirrors in a
 * barber's. Every fit-out keeps a clear walk from the doorway to the back.
 *
 * A stand-in for Lane 11's fit-out modules on Lane 7's interior kit: it
 * builds against the same contract, so swapping it is this file alone.
 */

import { Color } from 'three';
import { MALL_FRONT, type Brand, type BrandCategory, type UnitContract } from '@roomate/content';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;
type Rgb = readonly [number, number, number];

export function rgb(hex: string): Rgb {
  const colour = new Color(hex);
  return [colour.r, colour.g, colour.b];
}

/** Neutrals that sit between a brand's own colours on a rail or a shelf. */
const NEUTRALS: readonly Rgb[] = [
  '#2b2b2d',
  '#e8e2d6',
  '#8c7b6a',
  '#4a5a6a',
  '#b9aa95',
  '#f4f1ea',
].map(rgb);

/** Unit-local placing: `u` along the front from its middle, `d` inward from the glass, `y` up from the floor. */
export interface Fitter {
  readonly w: number;
  readonly depth: number;
  readonly floor: number;
  put(
    key: MallMaterialKey,
    u: number,
    y: number,
    d: number,
    su: number,
    sy: number,
    sd: number,
    colour?: Rgb,
  ): void;
  /** A colour from the brand, cycling through its palette and the neutrals. */
  tone(index: number): Rgb;
}

export function fitter(b: Builder, contract: UnitContract, brand?: Brand): Fitter {
  const { front, frontage, depth, floorY } = contract;
  const alongX = front.nz !== 0;
  const palette =
    brand === undefined
      ? []
      : [brand.palette.primary, brand.palette.secondary, brand.palette.accent].map(rgb);
  return {
    w: frontage,
    depth,
    floor: floorY,
    put(key, u, y, d, su, sy, sd, colour) {
      const x = front.x + (alongX ? u : 0) - front.nx * d;
      const z = front.z + (alongX ? 0 : u) - front.nz * d;
      const options = colour === undefined ? {} : { colour };
      if (alongX) b.box(key, x, floorY + y, z, su, sy, sd, options);
      else b.box(key, x, floorY + y, z, sd, sy, su, options);
    },
    tone(index) {
      const all = [...palette, ...NEUTRALS];
      return all[index % all.length] ?? [1, 1, 1];
    },
  };
}

/** Rows of goods on a run of shelving: `rows` shelves, packed in brand and neutral colours. */
function shelving(
  f: Fitter,
  u: number,
  d: number,
  length: number,
  alongU: boolean,
  rows: number,
  seed: number,
): void {
  const height = 0.4 + rows * 0.42;
  const deep = 0.45;
  /* A run along a side wall faces into the shop: away from the wall it stands on. */
  const into = u > 0 ? -1 : 1;
  if (alongU) f.put('darkMetal', u, height / 2, d, length, height, 0.04);
  else f.put('darkMetal', u, height / 2, d, 0.04, height, length);
  for (let r = 0; r < rows; r += 1) {
    const y = 0.3 + r * 0.42;
    if (alongU) f.put('steel', u, y, d - deep / 2, length, 0.025, deep);
    else f.put('steel', u + (into * deep) / 2, y, d, deep, 0.025, length);
    const count = Math.floor(length / 0.22);
    for (let i = 0; i < count; i += 1) {
      const t = -length / 2 + 0.11 + i * 0.22;
      const h = 0.16 + ((i * 7 + r * 3 + seed) % 4) * 0.04;
      const colour = f.tone(i * 3 + r + seed);
      if (alongU) f.put('goods', u + t, y + h / 2 + 0.013, d - 0.22, 0.18, h, 0.26, colour);
      else f.put('goods', u + into * 0.22, y + h / 2 + 0.013, d + t, 0.26, h, 0.18, colour);
    }
  }
}

/** A rail of hanging garments, the garments in a run of colours. */
function rail(
  f: Fitter,
  u: number,
  d: number,
  length: number,
  alongU: boolean,
  seed: number,
): void {
  const y = 1.55;
  if (alongU) f.put('steel', u, y, d, length, 0.03, 0.03);
  else f.put('steel', u, y, d, 0.03, 0.03, length);
  const count = Math.floor(length / 0.11);
  for (let i = 0; i < count; i += 1) {
    const t = -length / 2 + 0.06 + i * 0.11;
    const long = (i + seed) % 5 === 0 ? 1.1 : 0.85;
    const colour = f.tone(Math.floor((i + seed) / 3));
    if (alongU) f.put('goods', u + t, y - long / 2 - 0.04, d, 0.035, long, 0.46, colour);
    else f.put('goods', u, y - long / 2 - 0.04, d + t, 0.46, long, 0.035, colour);
  }
}

/** A low table with folded stacks on it. */
function stackTable(f: Fitter, u: number, d: number, seed: number): void {
  f.put('timber', u, 0.76, d, 1.6, 0.05, 0.9);
  f.put('darkMetal', u, 0.37, d, 1.4, 0.74, 0.7);
  for (let i = 0; i < 6; i += 1) {
    const su = -0.55 + (i % 3) * 0.55;
    const sd = i < 3 ? -0.2 : 0.2;
    const h = 0.1 + ((i + seed) % 3) * 0.05;
    f.put('goods', u + su, 0.785 + h / 2, d + sd, 0.36, h, 0.28, f.tone(i + seed));
  }
}

/** A window figure on a plinth, dressed in the brand's colours. */
function mannequin(f: Fitter, u: number, d: number, seed: number): void {
  f.put('stone', u, 0.08, d, 0.6, 0.16, 0.6);
  f.put('goods', u, 1.0, d, 0.36, 1.0, 0.22, f.tone(seed));
  f.put('goods', u, 1.62, d, 0.2, 0.24, 0.2, [0.92, 0.9, 0.86]);
  f.put('steel', u, 0.33, d, 0.03, 0.34, 0.03);
}

/** A sales counter with a till screen. */
function counter(f: Fitter, u: number, d: number, length: number, brand: Brand): void {
  f.put('timber', u, 1.0, d, length, 0.05, 0.7);
  f.put('goods', u, 0.49, d, length, 0.98, 0.66, rgb(brand.palette.primary));
  f.put('darkMetal', u + length / 2 - 0.4, 1.2, d, 0.36, 0.26, 0.04);
  f.put('goodsGlow', u + length / 2 - 0.4, 1.2, d - 0.025, 0.32, 0.2, 0.01, [0.75, 0.85, 0.95]);
}

/** A wall of lit menu boards or screens across the back. */
function backBoards(f: Fitter, count: number, brand: Brand, height = 0.75): void {
  const width = Math.min(1.3, (f.w - 1.2) / count - 0.15);
  for (let i = 0; i < count; i += 1) {
    const u = -((count - 1) * (width + 0.15)) / 2 + i * (width + 0.15);
    f.put('darkMetal', u, 2.6, f.depth - 0.18, width + 0.06, height + 0.06, 0.05);
    const colour = i % 2 === 0 ? rgb(brand.palette.primary) : rgb(brand.palette.paper);
    f.put('goodsGlow', u, 2.6, f.depth - 0.21, width, height, 0.01, colour);
  }
}

/** A small round cafe table with two chairs. */
function cafeTable(f: Fitter, u: number, d: number): void {
  f.put('stone', u, 0.74, d, 0.7, 0.04, 0.7);
  f.put('darkMetal', u, 0.37, d, 0.06, 0.74, 0.06);
  for (const s of [-1, 1]) {
    f.put('timber', u + s * 0.6, 0.45, d, 0.42, 0.04, 0.42);
    f.put('timber', u + s * 0.8, 0.75, d, 0.04, 0.6, 0.42);
    f.put('darkMetal', u + s * 0.6, 0.22, d, 0.04, 0.44, 0.04);
  }
}

type Fit = (f: Fitter, brand: Brand, seed: number) => void;

const apparel: Fit = (f, _brand, seed) => {
  const side = f.w / 2 - 0.45;
  rail(f, -side, f.depth / 2 + 0.6, f.depth - 3.4, false, seed);
  rail(f, side, f.depth / 2 + 0.6, f.depth - 3.4, false, seed + 5);
  rail(f, 0, f.depth - 0.6, f.w - 2.4, true, seed + 9);
  stackTable(f, -f.w / 4, 3.6, seed);
  if (f.w > 9) stackTable(f, f.w / 4, 3.6, seed + 2);
  mannequin(f, -f.w / 2 + 1.0, 0.9, seed);
  mannequin(f, f.w / 2 - 1.0, 0.9, seed + 1);
  if (f.w > 9) mannequin(f, -f.w / 2 + 2.0, 1.0, seed + 2);
};

const shoes: Fit = (f, _brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2 + 0.5, f.depth - 2.8, false, 5, seed);
  shelving(f, f.w / 2 - 0.3, f.depth / 2 + 0.5, f.depth - 2.8, false, 5, seed + 3);
  f.put('timber', 0, 0.45, 4.5, 2.4, 0.06, 0.5);
  f.put('darkMetal', 0, 0.21, 4.5, 2.2, 0.42, 0.4);
  mannequin(f, -f.w / 2 + 1.1, 0.9, seed);
};

const tech: Fit = (f, brand, seed) => {
  for (const d of [3.0, 5.6]) {
    f.put('plaster', 0, 0.45, d, Math.min(3.6, f.w - 3), 0.9, 1.0);
    for (let i = 0; i < 4; i += 1) {
      const u = -1.2 + i * 0.8;
      f.put('darkMetal', u, 0.95, d, 0.5, 0.02, 0.32);
      f.put('goodsGlow', u, 0.962, d, 0.44, 0.005, 0.26, f.tone(i + seed));
    }
  }
  backBoards(f, Math.max(3, Math.floor(f.w / 1.8)), brand, 0.9);
  counter(f, f.w / 2 - 1.6, f.depth - 2.2, 2.0, brand);
};

const goodsShop: Fit = (f, brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2 + 0.4, f.depth - 2.4, false, 5, seed);
  shelving(f, f.w / 2 - 0.3, f.depth / 2 + 0.4, f.depth - 2.4, false, 5, seed + 2);
  shelving(f, 0, f.depth - 0.35, f.w - 1.6, true, 5, seed + 4);
  for (const u of f.w > 9 ? [-2.4, 2.4] : [-1.3]) {
    shelving(f, u, 4.8, 3.0, false, 3, seed + 6);
    shelving(f, u + 0.5, 4.8, 3.0, false, 3, seed + 7);
  }
  counter(f, f.w / 2 - 1.5, 1.8, 1.8, brand);
};

const cafe: Fit = (f, brand, _seed) => {
  counter(f, 0, f.depth - 2.6, f.w - 2.4, brand);
  f.put('glass', -f.w / 4, 1.3, f.depth - 2.6, 1.6, 0.5, 0.6);
  backBoards(f, 3, brand);
  f.put('steel', 0, 1.0, f.depth - 0.6, f.w - 1.4, 0.06, 0.6);
  cafeTable(f, -f.w / 4, 2.4);
  cafeTable(f, f.w / 4, 2.4);
  if (f.w > 9) cafeTable(f, 0, 4.4);
};

const foodCounter: Fit = (f, brand, _seed) => {
  counter(f, 0, 1.4, f.w - 1.4, brand);
  backBoards(f, 4, brand, 0.7);
  /* The kitchen behind: steel benches, a hood, a fryer's glow. */
  f.put('steel', 0, 0.9, f.depth - 1.0, f.w - 1.2, 0.06, 0.8);
  f.put('steel', 0, 0.45, f.depth - 1.0, f.w - 1.2, 0.9, 0.75);
  f.put('steel', 0, 3.3, f.depth - 1.0, f.w - 1.6, 0.5, 1.0);
  f.put('goodsGlow', -f.w / 4, 0.96, f.depth - 1.0, 0.8, 0.02, 0.5, [1, 0.55, 0.2]);
};

const barber: Fit = (f, brand, seed) => {
  for (let i = 0; i < 3; i += 1) {
    const d = 2.6 + i * 2.2;
    f.put('steel', -f.w / 2 + 0.25, 1.6, d, 0.04, 1.2, 1.1);
    f.put('goods', -f.w / 2 + 1.2, 0.55, d, 0.6, 0.16, 0.6, rgb(brand.palette.primary));
    f.put('darkMetal', -f.w / 2 + 1.2, 0.25, d, 0.12, 0.5, 0.12);
    f.put('goods', -f.w / 2 + 1.5, 0.95, d, 0.12, 0.7, 0.6, rgb(brand.palette.primary));
  }
  f.put('timber', f.w / 2 - 0.5, 0.45, 4.5, 0.5, 0.06, 3.0);
  shelving(f, f.w / 2 - 0.3, f.depth - 1.6, 2.0, false, 3, seed);
};

const bank: Fit = (f, brand, _seed) => {
  counter(f, 0, f.depth - 3.0, f.w - 1.6, brand);
  f.put('glass', 0, 1.7, f.depth - 3.2, f.w - 1.6, 1.4, 0.02);
  for (const u of [-f.w / 2 + 0.6, -f.w / 2 + 1.5]) {
    f.put('darkMetal', u, 0.8, 0.6, 0.75, 1.6, 0.4);
    f.put('goodsGlow', u, 1.15, 0.39, 0.4, 0.3, 0.01, [0.6, 0.8, 0.9]);
  }
  f.put('timber', f.w / 2 - 1.4, 0.75, 3.0, 1.4, 0.05, 0.8);
  backBoards(f, 2, brand);
};

const gym: Fit = (f, brand, seed) => {
  f.put('carpet', 0, 0.006, f.depth / 2, f.w - 0.5, 0.012, f.depth - 0.5);
  for (let i = 0; i < Math.floor(f.w / 2.2); i += 1) {
    const u = -f.w / 2 + 1.4 + i * 2.2;
    f.put('darkMetal', u, 0.6, 3.0, 0.8, 1.2, 1.6);
    f.put('goods', u, 1.25, 3.4, 0.5, 0.3, 0.1, rgb(brand.palette.primary));
  }
  f.put('steel', 0, 1.4, f.depth - 0.25, f.w - 1.2, 2.0, 0.03);
  shelving(f, f.w / 2 - 0.4, 6.5, 2.2, false, 3, seed);
};

const arcade: Fit = (f, brand, seed) => {
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < Math.floor((f.w - 2) / 1.1); i += 1) {
      const u = -f.w / 2 + 1.5 + i * 1.1;
      const d = 3.2 + row * 3.0;
      f.put('darkMetal', u, 0.9, d, 0.8, 1.8, 0.8);
      f.put('goodsGlow', u, 1.35, d - 0.41, 0.6, 0.45, 0.01, f.tone(i + row + seed));
      f.put('goodsGlow', u, 1.78, d - 0.41, 0.7, 0.12, 0.01, rgb(brand.palette.accent));
    }
  }
};

const home: Fit = (f, brand, seed) => {
  for (const [u, d] of [
    [-f.w / 4, 3.0],
    [f.w / 4, 5.5],
  ] as const) {
    f.put('goods', u, 0.005, d, 2.8, 0.01, 2.0, f.tone(seed + 4));
    f.put('goods', u, 0.25, d + 0.5, 2.2, 0.5, 0.9, f.tone(seed));
    f.put('goods', u, 0.65, d + 0.85, 2.2, 0.5, 0.2, f.tone(seed));
    f.put('timber', u, 0.4, d - 0.6, 1.0, 0.04, 0.5);
    f.put('steel', u + 1.4, 0.8, d + 0.6, 0.03, 1.6, 0.03);
    f.put('goodsGlow', u + 1.4, 1.65, d + 0.6, 0.3, 0.2, 0.3, [1, 0.88, 0.7]);
  }
  shelving(f, 0, f.depth - 0.35, f.w - 1.6, true, 4, seed);
  counter(f, f.w / 2 - 1.5, 1.8, 1.8, brand);
};

const florist: Fit = (f, brand, seed) => {
  for (let i = 0; i < 10; i += 1) {
    const u = -f.w / 2 + 0.8 + (i % 5) * ((f.w - 1.6) / 4);
    const d = i < 5 ? 1.2 : 2.4;
    f.put('steel', u, 0.25, d, 0.35, 0.5, 0.35);
    f.put('goods', u, 0.68, d, 0.5, 0.36, 0.5, f.tone(i + seed));
    f.put('goods', u, 0.95, d, 0.42, 0.22, 0.42, [0.2, 0.38, 0.16]);
  }
  counter(f, f.w / 2 - 1.5, f.depth - 2.0, 1.8, brand);
  shelving(f, -f.w / 2 + 0.3, f.depth - 2.0, 3.0, false, 3, seed);
};

/** The cinema's frontage units: lit poster cases and a box-office desk; the lobby itself is item 5. */
const cinema: Fit = (f, brand, seed) => {
  for (let i = 0; i < Math.floor((f.w - 1) / 1.6); i += 1) {
    const u = -f.w / 2 + 1.1 + i * 1.6;
    f.put('darkMetal', u, 1.6, f.depth - 0.15, 1.1, 1.7, 0.05);
    f.put('goodsGlow', u, 1.6, f.depth - 0.18, 1.0, 1.55, 0.01, f.tone(i + seed));
  }
  counter(f, 0, 4.0, Math.min(4, f.w - 2), brand);
  f.put('carpet', 0, 0.006, f.depth / 2, f.w - 0.5, 0.012, f.depth - 0.5);
};

const FITS: Partial<Readonly<Record<BrandCategory, Fit>>> = {
  fashion: apparel,
  sportswear: apparel,
  secondhand: apparel,
  shoes,
  electronics: tech,
  pharmacy: goodsShop,
  beauty: goodsShop,
  convenience: goodsShop,
  supermarket: goodsShop,
  bookshop: goodsShop,
  kiosk: goodsShop,
  hardware: goodsShop,
  coffee: cafe,
  bakery: cafe,
  'ice-cream': cafe,
  'bubble-tea': cafe,
  'juice-bar': cafe,
  burgers: cafe,
  'fine-dining': cafe,
  'fried-chicken': foodCounter,
  pizza: foodCounter,
  noodles: foodCounter,
  barber,
  bank,
  gym,
  arcade,
  'home-furniture': home,
  florist,
  cinema,
};

/**
 * The brand's own room: a feature wall in its primary across the back, its
 * secondary on the side walls up to the dropped ceiling, and a floor field
 * in a toned neutral, so no unit reads as an empty white box through the
 * glass, whatever stands in it.
 */
function dress(f: Fitter, brand: Brand): void {
  const top = MALL_FRONT.clearHeight - 0.05;
  f.put('goods', 0, top / 2, f.depth - 0.13, f.w - 0.5, top, 0.02, rgb(brand.palette.primary));
  for (const side of [-1, 1]) {
    f.put(
      'goods',
      side * (f.w / 2 - 0.22),
      top / 2,
      f.depth / 2 + 0.4,
      0.02,
      top,
      f.depth - 1.2,
      rgb(brand.palette.secondary),
    );
  }
  f.put('goods', 0, 0.004, f.depth / 2 + 0.3, f.w - 0.6, 0.006, f.depth - 1.4, f.tone(5));
  /* A lit cove where the walls meet the ceiling, all the way round. */
  f.put('goodsGlow', 0, top - 0.06, f.depth - 0.16, f.w - 0.6, 0.04, 0.02, [1, 0.9, 0.75]);
}

/** Fit a let unit out for its brand. Food-court slots take the counter fit whatever the food. */
export function fitOut(b: Builder, contract: UnitContract, brand: Brand, seed: number): void {
  const f = fitter(b, contract, brand);
  dress(f, brand);
  const fit =
    contract.unit.category === 'food-court' ? foodCounter : (FITS[brand.category] ?? goodsShop);
  fit(f, brand, seed);
}
