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

import {
  MALL_FRONT,
  REST,
  restaurantLook,
  type Brand,
  type BrandCategory,
  type UnitContract,
} from '@roomate/content';
import {
  backBoards,
  cafeTable,
  counter,
  fitter,
  mannequin,
  rail,
  rgb,
  shelving,
  stackTable,
  type Builder,
  type Fit,
  type FitFootprint,
  type FitMark,
  type PlacedModel,
  type Fitter,
} from './fitKit.ts';
import { restaurantFit } from './dining/restaurantFits.ts';
import { SPECIAL_FITS, convenienceFit } from './shopFitSpecial.ts';

export { fitter, rgb, type FitMark } from './fitKit.ts';

const apparel: Fit = (f, brand, seed) => {
  const side = f.w / 2 - 0.45;
  rail(f, -side, f.depth / 2 + 0.6, f.depth - 3.4, false, seed);
  rail(f, side, f.depth / 2 + 0.6, f.depth - 3.4, false, seed + 5);
  rail(f, 0, f.depth - 0.6, f.w - 2.4, true, seed + 9);
  stackTable(f, -f.w / 4, 3.6, seed);
  if (f.w > 9) stackTable(f, f.w / 4, 3.6, seed + 2);
  mannequin(f, -f.w / 2 + 1.0, 0.9, seed);
  mannequin(f, f.w / 2 - 1.0, 0.9, seed + 1);
  if (f.w > 9) mannequin(f, -f.w / 2 + 2.0, 1.0, seed + 2);
  f.mark({ kind: 'staff', u: f.w / 4, d: f.depth - 1.3, du: 0, dd: 1 });
  counter(f, -f.w / 2 + 2.2, f.depth - 2.4, 2.0, brand);
};

const shoes: Fit = (f, brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2 + 0.5, f.depth - 2.8, false, 5, seed);
  shelving(f, f.w / 2 - 0.3, f.depth / 2 + 0.5, f.depth - 2.8, false, 5, seed + 3);
  f.put('timber', 0, 0.45, 4.5, 2.4, 0.06, 0.5);
  f.put('darkMetal', 0, 0.21, 4.5, 2.2, 0.42, 0.4);
  mannequin(f, -f.w / 2 + 1.1, 0.9, seed);
  counter(f, 0, f.depth - 1.6, 2.0, brand);
  f.mark({ kind: 'staff', u: 1.6, d: 4.5, du: -1, dd: 0 });
};

const tech: Fit = (f, brand, seed) => {
  for (const d of [3.0, 5.6]) {
    f.put('plaster', 0, 0.45, d, Math.min(3.6, f.w - 3), 0.9, 1.0);
    for (let i = 0; i < 4; i += 1) {
      const u = -1.2 + i * 0.8;
      f.put('darkMetal', u, 0.95, d, 0.5, 0.02, 0.32);
      f.put('goodsGlow', u, 0.962, d, 0.44, 0.005, 0.26, f.tone(i + seed));
      if (i % 2 === 0) f.mark({ kind: 'browse', u: u + 0.4, d: d - 0.85, du: 0, dd: 1 });
    }
    f.mark({ kind: 'staff', u: 1.4, d: d + 0.85, du: 0, dd: -1 });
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
  f.mark({ kind: 'staff', u: -0.6, d: f.depth - 1.0, du: 0, dd: -1 });
};

const cafe: Fit = (f, brand, _seed) => {
  counter(f, 0, f.depth - 2.6, f.w - 2.4, brand);
  f.put('glass', -f.w / 4, 1.3, f.depth - 2.6, 1.6, 0.5, 0.6);
  backBoards(f, 3, brand);
  f.put('steel', 0, 1.0, f.depth - 0.6, f.w - 1.4, 0.06, 0.6);
  cafeTable(f, -f.w / 4, 2.4);
  cafeTable(f, f.w / 4, 2.4);
  if (f.w > 9) cafeTable(f, 0, 4.4);
  else if (f.depth - 2.6 > 5.6) for (const s of [-1, 1]) cafeTable(f, (s * f.w) / 4, 4.6);
  f.model({
    asset: 'ph-standing-chalkboard-01',
    part: 'standing_chalkboard_01',
    level: 1,
    u: f.w / 2 - 0.9,
    d: 0.8,
    du: 1,
    dd: 0,
  });
  f.mark({ kind: 'staff', u: -f.w / 4, d: f.depth - 1.9, du: 0, dd: -1 });
};

/** Food under a sneeze guard, in warm pans, along the front of a food counter. */
const PANS: readonly (readonly [number, number, number])[] = [
  [0.95, 0.62, 0.22],
  [0.62, 0.3, 0.16],
  [0.98, 0.84, 0.42],
  [0.45, 0.62, 0.22],
  [0.88, 0.36, 0.2],
];

const foodCounter: Fit = (f, brand, seed) => {
  counter(f, 0, 1.4, f.w - 1.4, brand);
  const display = Math.min(3.2, f.w - 3);
  f.put('glass', -0.6, 1.25, 1.25, display, 0.42, 0.04);
  f.put('glass', -0.6, 1.46, 1.42, display, 0.03, 0.34);
  for (let i = 0; i < 5; i += 1) {
    const u = -0.6 - display / 2 + 0.34 + i * ((display - 0.68) / 4);
    f.put('steel', u, 1.04, 1.45, 0.5, 0.04, 0.4);
    f.put('goodsGlow', u, 1.07, 1.45, 0.44, 0.03, 0.34, PANS[(i + seed) % PANS.length]);
  }
  /* Trays stacked at the end, and the pick-up lamp. */
  for (let i = 0; i < 6; i += 1)
    f.put(
      'goods',
      f.w / 2 - 0.9,
      1.06 + i * 0.025,
      1.2,
      0.46,
      0.02,
      0.34,
      rgb(brand.palette.secondary),
    );
  f.put('goodsGlow', f.w / 2 - 0.9, 2.45, 1.4, 0.5, 0.12, 0.12, rgb(brand.palette.accent));
  backBoards(f, 4, brand, 0.7);
  /* The kitchen behind: steel benches, a hood, a fryer's glow. */
  f.put('steel', 0, 0.9, f.depth - 1.0, f.w - 1.2, 0.06, 0.8);
  f.put('steel', 0, 0.45, f.depth - 1.0, f.w - 1.2, 0.9, 0.75);
  f.put('steel', 0, 3.3, f.depth - 1.0, f.w - 1.6, 0.5, 1.0);
  f.put('goodsGlow', -f.w / 4, 0.96, f.depth - 1.0, 0.8, 0.02, 0.5, [1, 0.55, 0.2]);
  f.mark({ kind: 'cook', u: -f.w / 4, d: f.depth - 2.0, du: 0, dd: 1 });
  f.mark({ kind: 'cook', u: f.w / 5, d: f.depth - 2.0, du: 0, dd: 1 });
};

const barber: Fit = (f, brand, seed) => {
  const { stoolM, footrestM } = REST.cutFor;
  for (let i = 0; i < 3; i += 1) {
    const d = 2.6 + i * 2.2;
    f.put('steel', -f.w / 2 + 0.25, 1.6, d, 0.04, 1.2, 1.1);
    /* Pumped up to a stool's height for whoever cuts his hair, with a rest for his feet. */
    f.put('goods', -f.w / 2 + 1.23, stoolM - 0.07, d, 0.42, 0.14, 0.6, rgb(brand.palette.primary));
    f.put('darkMetal', -f.w / 2 + 1.23, (stoolM - 0.14) / 2, d, 0.12, stoolM - 0.14, 0.12);
    f.put('goods', -f.w / 2 + 1.5, stoolM + 0.24, d, 0.12, 0.6, 0.6, rgb(brand.palette.primary));
    f.put('steel', -f.w / 2 + 0.96, footrestM - 0.015, d, 0.16, 0.03, 0.36);
    f.put('steel', -f.w / 2 + 1.08, footrestM - 0.06, d, 0.3, 0.03, 0.05);
    if (i < 2) {
      f.mark({ kind: 'seat', u: -f.w / 2 + 1.16, d, du: -1, dd: 0, seatY: stoolM });
      f.mark({ kind: 'staff', u: -f.w / 2 + 1.3, d: d + 0.75, du: -0.6, dd: -1 });
    }
  }
  f.put('timber', f.w / 2 - 0.5, 0.45, 4.5, 0.5, 0.06, 3.0);
  shelving(f, f.w / 2 - 0.3, f.depth - 1.6, 2.0, false, 3, seed);
  counter(f, 0.6, 1.6, 1.4, brand);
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
  f.mark({ kind: 'staff', u: f.w / 2 - 1.4, d: 3.7, du: 0, dd: -1 });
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
  counter(f, -f.w / 2 + 2.0, 1.4, 2.4, brand);
  f.mark({ kind: 'staff', u: 0, d: 4.6, du: 0, dd: -1 });
};

const arcade: Fit = (f, brand, seed) => {
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < Math.floor((f.w - 2) / 1.1); i += 1) {
      const u = -f.w / 2 + 1.5 + i * 1.1;
      const d = 3.2 + row * 3.0;
      f.put('darkMetal', u, 0.9, d, 0.8, 1.8, 0.8);
      f.put('goodsGlow', u, 1.35, d - 0.41, 0.6, 0.45, 0.01, f.tone(i + row + seed));
      f.put('goodsGlow', u, 1.78, d - 0.41, 0.7, 0.12, 0.01, rgb(brand.palette.accent));
      if ((i + row) % 2 === 0) f.mark({ kind: 'browse', u, d: d - 0.85, du: 0, dd: 1 });
    }
  }
  counter(f, f.w / 2 - 1.8, f.depth - 1.4, 2.0, brand);
};

/** A furniture shop's room sets: a real sofa, armchair, coffee table and a lamp on a side table. */
const home: Fit = (f, brand, seed) => {
  /* One room set every five metres of frontage, staggered in depth: an anchor is a showroom. */
  const sets = Math.max(2, Math.floor(f.w / 5));
  const layout: (readonly [number, number])[] = [];
  for (let i = 0; i < sets; i += 1) {
    layout.push([
      -f.w / 2 + (f.w * (i + 0.5)) / sets,
      i % 2 === 0 ? 3.0 : Math.min(5.5, f.depth - 3),
    ]);
  }
  for (const [u, d] of layout) {
    f.put('goods', u, 0.005, d, 2.8, 0.01, 2.0, f.tone(seed + 4));
    f.model({
      asset: 'ph-sofa-01',
      part: 'Sofa_01',
      level: 1,
      u,
      d: d + 0.6,
      du: 0,
      dd: -1,
      scale: 1.2,
    });
    f.model({
      asset: 'ph-modern-coffee-table-01',
      part: 'modern_coffee_table_01',
      level: 1,
      u,
      d: d - 0.4,
      du: 1,
      dd: 0,
    });
    f.model({
      asset: 'ph-modern-arm-chair-01',
      part: 'modern_arm_chair_01',
      level: 1,
      u: u - 1.3,
      d: d - 0.5,
      du: 1,
      dd: 0,
    });
    f.model({
      asset: 'ph-side-table-01',
      part: 'side_table_01',
      level: 1,
      u: u + 1.3,
      d: d + 0.6,
      du: 0,
      dd: -1,
    });
    f.model({
      asset: 'ph-ceramic-vase-01',
      part: 'ceramic_vase_01',
      level: 1,
      u: u + 1.3,
      d: d + 0.6,
      y: 0.55,
      du: 0,
      dd: -1,
    });
  }
  shelving(f, 0, f.depth - 0.35, f.w - 1.6, true, 4, seed);
  counter(f, f.w / 2 - 1.5, 1.8, 1.8, brand);
  f.mark({ kind: 'staff', u: 0, d: 4.3, du: -1, dd: 0 });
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
  f.mark({ kind: 'staff', u: 0, d: 1.9, du: 0, dd: -1 });
};

/** The cinema's frontage units: lit poster cases and a box-office desk; the lobby itself is item 5. */
const cinema: Fit = (f, brand, seed) => {
  for (let i = 0; i < Math.floor((f.w - 1) / 1.6); i += 1) {
    const u = -f.w / 2 + 1.1 + i * 1.6;
    f.put('darkMetal', u, 1.6, f.depth - 0.15, 1.1, 1.7, 0.05);
    f.put('goodsGlow', u, 1.6, f.depth - 0.18, 1.0, 1.55, 0.01, f.tone(i + seed));
  }
  counter(f, 0, 4.0, Math.min(4, f.w - 2), brand);
  f.mark({ kind: 'staff', u: -f.w / 3, d: 6.5, du: 0, dd: -1 });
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
  convenience: convenienceFit,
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

/** Fit a let unit out for its brand: a restaurant its own room, other food-court slots the counter fit. */
export function fitOut(b: Builder, contract: UnitContract, brand: Brand, seed: number): void {
  const f = fitter(b, contract, brand);
  /* A restaurant lays its own walls and floor; every other shop takes the brand's room. */
  if (contract.unit.fit !== undefined || restaurantLook(brand.id) === undefined) dress(f, brand);
  fitFor(contract, brand)(f, brand, seed);
}

/** The spots a let unit's fit leaves for people, unit-local. Nothing is built. */
/** The gallery models a unit's fit stands, in the world: what `MallDressing.tsx` draws. */
export function fitModels(contract: UnitContract, brand: Brand, seed: number): PlacedModel[] {
  const models: PlacedModel[] = [];
  fitFor(contract, brand)(fitter(null, contract, brand, undefined, models), brand, seed);
  return models;
}

export function fitMarks(contract: UnitContract, brand: Brand, seed: number): FitMark[] {
  const marks: FitMark[] = [];
  fitFor(contract, brand)(fitter(null, contract, brand, marks), brand, seed);
  return marks;
}

/** What a unit's fit stands on its floor, in the world: what its people walk round. */
export function fitFootprints(contract: UnitContract, brand: Brand, seed: number): FitFootprint[] {
  const footprints: FitFootprint[] = [];
  fitFor(contract, brand)(
    fitter(null, contract, brand, undefined, undefined, footprints),
    brand,
    seed,
  );
  return footprints;
}

function fitFor(contract: UnitContract, brand: Brand): Fit {
  if (contract.unit.fit !== undefined) return SPECIAL_FITS[contract.unit.fit];
  const look = restaurantLook(brand.id);
  if (look !== undefined) return restaurantFit(look);
  return contract.unit.category === 'food-court'
    ? foodCounter
    : (FITS[brand.category] ?? goodsShop);
}
