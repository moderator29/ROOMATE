/**
 * The fits a category alone does not give: the supermarket anchor, and the
 * specialists a mall is full of. Each reads as itself through the glass from
 * the gallery and leaves marks for its staff and its shoppers.
 *
 * - **Supermarket**: four staffed checkouts across the front, a trolley bay
 *   by the doors, a fresh-produce island, nine double-sided aisles under lit
 *   aisle numbers, and a wall of lit fridges at the back.
 * - **Toys**: low bright shelves, a play table with a train track round it,
 *   a tower of giant blocks in the window.
 * - **Phones**: a lit wall of handsets, two white demo tables, a repair bar.
 * - **Jewellery**: lit glass cases on dark plinths, lit wall cabinets, a
 *   velvet seat and a mirror.
 * - **Sports**: a shoe wall, kit rails, a treadmill on a running strip, bikes
 *   hung on the wall.
 * - **Books**: walls of spines, tables of piled books, a reading chair.
 * - **Pharmacy**: aisles of goods and a dispensary counter under a lit cross.
 * - **Fashion**: rails, mannequins, folded tables and three fitting rooms
 *   with curtains.
 */

import { REST, type Brand, type MallFitId } from '@roomate/content';
import {
  counter,
  mannequin,
  rail,
  rgb,
  shelving,
  stackTable,
  type Fit,
  type Fitter,
  type Rgb,
} from './fitKit.ts';

const WHITE: Rgb = [0.94, 0.94, 0.92];
const COOL: Rgb = [0.78, 0.9, 1];
const WARM: Rgb = [1, 0.86, 0.62];
const OFFER: Rgb = [0.98, 0.84, 0.18];
const RED: Rgb = [0.78, 0.16, 0.14];

/** One double-sided gondola running in from the glass, packed with goods both faces. */
function gondola(f: Fitter, u: number, d: number, length: number, seed: number): void {
  f.put('darkMetal', u, 0.75, d, 0.12, 1.5, length);
  f.put('steel', u, 1.56, d, 0.9, 0.04, length);
  for (const side of [-1, 1]) {
    for (let r = 0; r < 4; r += 1) {
      const y = 0.18 + r * 0.38;
      f.put('steel', u + side * 0.25, y, d, 0.4, 0.02, length);
      /* The price-tag strip along the shelf edge, a yellow offer tag every few products. */
      f.card('goods', u + side * 0.452, y - 0.025, d, length, 0.04, side, 0, WHITE);
      for (let k = 0; k < Math.floor(length / 1.3); k += 1)
        f.card(
          'goods',
          u + side * 0.455,
          y - 0.03,
          d - length / 2 + 0.5 + k * 1.3,
          0.12,
          0.07,
          side,
          0,
          OFFER,
        );
      const count = Math.floor(length / 0.32);
      for (let i = 0; i < count; i += 1) {
        const t = -length / 2 + 0.16 + i * 0.32;
        const h = 0.18 + ((i * 5 + r * 3 + seed) % 4) * 0.035;
        f.put(
          'goods',
          u + side * 0.27,
          y + h / 2 + 0.01,
          d + t,
          0.32,
          h,
          0.28,
          f.tone(i + r * 2 + seed + side),
        );
      }
    }
    f.mark({ kind: 'browse', u: u + side * 0.85, d: d + (side * length) / 5, du: -side, dd: 0 });
  }
}

/** A checkout: a belt counter running in from the glass, the till, a bag well. */
function checkout(f: Fitter, u: number, brand: Brand): void {
  const d = 2.2;
  f.put('goods', u, 0.42, d, 0.62, 0.84, 1.9, rgb(brand.palette.secondary));
  f.put('darkMetal', u, 0.855, d - 0.15, 0.48, 0.03, 1.4);
  f.put('steel', u, 0.86, d + 0.85, 0.62, 0.02, 0.4);
  f.put('darkMetal', u + 0.18, 1.12, d + 0.55, 0.3, 0.22, 0.04);
  f.put('goodsGlow', u + 0.18, 1.12, d + 0.525, 0.26, 0.18, 0.01, COOL);
  /* The lane light, a numbered lamp on a pole. */
  f.put('steel', u - 0.25, 1.4, d + 0.9, 0.04, 1.1, 0.04);
  f.put('goodsGlow', u - 0.25, 2.0, d + 0.9, 0.22, 0.22, 0.06, rgb(brand.palette.primary));
  /* The bagging well at the end of the belt: a frame with a stack of folded bags on its hook. */
  f.put('steel', u, 0.75, d - 1.05, 0.5, 0.02, 0.02);
  for (const s of [-0.24, 0.24]) f.put('steel', u + s, 0.4, d - 1.05, 0.02, 0.8, 0.02);
  f.put('goods', u, 0.6, d - 1.05, 0.34, 0.26, 0.05, rgb(brand.palette.primary));
  /* Impulse rack beside the lane: small bright packs on four short shelves. */
  for (let r = 0; r < 4; r += 1) {
    f.put('darkMetal', u - 0.5, 0.35 + r * 0.3, d + 0.3, 0.3, 0.02, 0.5);
    for (let k = 0; k < 3; k += 1)
      f.put(
        'goods',
        u - 0.5,
        0.42 + r * 0.3,
        d + 0.12 + k * 0.17,
        0.2,
        0.12,
        0.12,
        f.tone(r * 3 + k),
      );
  }
  f.mark({ kind: 'till', u: u + 0.62, d: d + 0.4, du: -1, dd: 0 });
  f.mark({ kind: 'queue', u: u - 0.62, d: d + 0.1, du: 0, dd: 1, faceU: 0, faceD: -1 });
}

/** A trolley: a wire basket of rails on a low frame, the handle in the brand's colour. */
function trolley(f: Fitter, u: number, d: number, colour: Rgb): void {
  /* Basket floor, the two long sides and the ends, as rails. */
  f.put('steel', u, 0.46, d, 0.5, 0.015, 0.76);
  for (const s of [-0.25, 0.25]) {
    for (const y of [0.6, 0.76, 0.9]) f.put('steel', u + s, y, d, 0.012, 0.012, 0.78);
    for (let k = 0; k < 5; k += 1)
      f.put('steel', u + s, 0.68, d - 0.36 + k * 0.18, 0.01, 0.44, 0.01);
  }
  for (const e of [-0.38, 0.38]) {
    for (const y of [0.6, 0.76, 0.9]) f.put('steel', u, y, d + e, 0.5, 0.012, 0.012);
  }
  f.put('goods', u, 0.98, d - 0.44, 0.52, 0.04, 0.04, colour);
  f.put('darkMetal', u, 0.2, d, 0.44, 0.03, 0.7);
  for (const su of [-0.2, 0.2])
    for (const sd of [-0.32, 0.32])
      f.cyl('darkMetal', u + su, 0.0, d + sd, 0.04, 0.08, undefined, undefined, 8);
}

/** A stack of hand baskets by the doors, the brand's red, handles folded down. */
function basketStack(f: Fitter, u: number, d: number, colour: Rgb): void {
  f.put('darkMetal', u, 0.03, d, 0.5, 0.06, 0.38);
  for (let k = 0; k < 7; k += 1)
    f.put('goods', u, 0.1 + k * 0.07, d, 0.46 - k * 0.004, 0.06, 0.34, colour);
  f.put('darkMetal', u, 0.6, d - 0.15, 0.4, 0.02, 0.02);
}

/** A two-slot bin: general and recycling, each with its coloured lid. */
function bins(f: Fitter, u: number, d: number): void {
  for (const [s, lid] of [
    [-0.22, [0.3, 0.3, 0.32]],
    [0.22, [0.2, 0.55, 0.3]],
  ] as const) {
    f.cyl('darkMetal', u + s, 0, d, 0.18, 0.8, undefined, undefined, 12);
    f.cyl('goods', u + s, 0.8, d, 0.19, 0.04, lid, undefined, 12);
  }
}

const PRODUCE: readonly Rgb[] = [
  [0.42, 0.68, 0.2],
  [0.9, 0.3, 0.2],
  [0.98, 0.66, 0.16],
  [0.95, 0.86, 0.3],
  [0.3, 0.52, 0.18],
  [0.62, 0.2, 0.35],
];

const supermarket: Fit = (f, brand, seed) => {
  const half = f.w / 2;
  for (const u of [-half + 1.6, -half + 3.6, half - 3.6, half - 1.6]) checkout(f, u, brand);
  for (let i = 0; i < 5; i += 1) trolley(f, -4.4, 0.9 + i * 0.28, rgb(brand.palette.primary));
  trolley(f, 3.4, 4.6, rgb(brand.palette.primary));
  /* Fresh produce on angled crates. */
  for (const u of [-1.6, 1.6]) {
    f.put('timber', u, 0.4, 3.6, 2.2, 0.8, 1.2);
    for (let i = 0; i < 8; i += 1) {
      const pu = u - 0.82 + (i % 4) * 0.55;
      const pd = 3.6 + (i < 4 ? -0.28 : 0.28);
      f.put('goods', pu, 0.86, pd, 0.5, 0.12, 0.5, PRODUCE[(i + seed) % PRODUCE.length] ?? WHITE);
    }
    f.mark({ kind: 'browse', u, d: 2.6, du: 0, dd: 1 });
  }
  /* In the aisle between two gondolas, clear of the end caps and the produce. */
  f.mark({ kind: 'staff', u: 2.4, d: 4.1, du: 0, dd: -1 });
  /* Nine aisles. */
  for (let i = 0; i < 9; i += 1) {
    const u = -half + 2.4 + i * ((f.w - 4.8) / 8);
    gondola(f, u, 6.5, 4.0, seed + i * 3);
    f.put('goodsGlow', u + 1.2, 3.1, 5.0, 0.5, 0.3, 0.03, rgb(brand.palette.primary));
    f.card('goods', u + 1.2, 2.88, 4.98, 0.9, 0.14, 0, -1, f.tone(i + 1));
    f.put('steel', u + 1.2, 3.6, 5.0, 0.01, 0.7, 0.01);
  }
  f.mark({ kind: 'staff', u: -half + 3.6, d: 6.0, du: 1, dd: 0 });
  /* The fridge wall. */
  f.put('darkMetal', 0, 1.1, f.depth - 0.45, f.w - 1, 2.2, 0.7);
  f.put('goodsGlow', 0, 1.15, f.depth - 0.8, f.w - 1.3, 1.9, 0.01, COOL);
  for (let i = 0; i < 20; i += 1)
    f.put(
      'darkMetal',
      -f.w / 2 + 0.9 + i * ((f.w - 1.8) / 19),
      1.15,
      f.depth - 0.82,
      0.05,
      2.0,
      0.03,
    );
  /* The customer-service desk by the doors, clear of the checkouts, the trolleys and the aisles. */
  counter(f, 5.6, 2.2, 2.0, brand);
  /* Hand baskets and bins either side of the doors. */
  for (const u of [-half + 0.6, half - 0.6]) basketStack(f, u, 0.8, RED);
  bins(f, -half + 1.4, 0.6);
  bins(f, half - 1.4, 0.6);
  /* A promotion stacked on the end of every other aisle, facing the front, a lit price card on top. */
  for (let i = 0; i < 9; i += 2) {
    const u = -half + 2.4 + i * ((f.w - 4.8) / 8);
    f.put('goods', u, 0.35, 4.2, 0.8, 0.7, 0.45, f.tone(i + seed + 3));
    f.put('goods', u, 0.75, 4.2, 0.7, 0.1, 0.4, f.tone(i + seed + 4));
    f.put('darkMetal', u, 1.15, 4.0, 0.03, 0.7, 0.03);
    f.card('goodsGlow', u, 1.5, 3.98, 0.42, 0.28, 0, -1, OFFER);
    f.card('goods', u, 1.48, 3.975, 0.26, 0.08, 0, -1, RED);
  }
  /*
   * An open freezer island in the front hall, lit inside, packs laid in rows:
   * between the trolleys and the produce, clear of the checkout lanes and
   * the aisle mouths so the walk from a till into the aisles goes round it.
   */
  const ice = { u: -6.0, d: 3.0, long: 2.4 };
  f.put('steel', ice.u, 0.4, ice.d, ice.long, 0.8, 0.9);
  f.flat('goodsGlow', ice.u, 0.81, ice.d, ice.long - 0.1, 0.8, COOL);
  const packs = Math.floor(ice.long / 0.68);
  for (let k = 0; k < packs * 2; k += 1)
    f.put(
      'goods',
      ice.u - ((packs - 1) * 0.68) / 2 + Math.floor(k / 2) * 0.68,
      0.84,
      ice.d + (k % 2 === 0 ? -0.2 : 0.2),
      0.6,
      0.05,
      0.3,
      f.tone(k + seed),
    );
  f.put('glass', ice.u, 0.95, ice.d, ice.long, 0.02, 0.9);
  f.mark({ kind: 'browse', u: ice.u, d: ice.d - 0.9, du: 0, dd: 1 });
  /* The bakery counter on the other side of the front hall: a glass case of loaves, a lit sign over it. */
  f.put('goods', 9, 0.45, 3.0, 4.0, 0.9, 0.8, WHITE);
  f.put('glass', 9, 1.15, 3.0, 3.9, 0.5, 0.7);
  for (let k = 0; k < 10; k += 1)
    f.ball(
      'goods',
      7.3 + k * 0.38,
      1.0,
      3.0 + (k % 2 === 0 ? -0.12 : 0.12),
      0.1,
      0.6,
      k % 3 === 0 ? [0.6, 0.35, 0.17] : [0.79, 0.54, 0.29],
    );
  f.put('darkMetal', 9, 2.7, 3.6, 2.2, 0.45, 0.06);
  f.card('goodsGlow', 9, 2.7, 3.565, 2.0, 0.35, 0, -1, WARM);
  f.mark({ kind: 'staff', u: 8.2, d: 3.75, du: 0, dd: -1 });
  f.mark({ kind: 'staff', u: 9.8, d: 3.75, du: 0, dd: -1 });
  f.mark({ kind: 'queue', u: 9, d: 2.2, du: 0, dd: -1, faceU: 0, faceD: 1 });
};

const toys: Fit = (f, brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2 + 0.6, f.depth - 3.4, false, 3, seed);
  shelving(f, f.w / 2 - 0.3, f.depth / 2 + 0.6, f.depth - 3.4, false, 3, seed + 2);
  /* The play table and the track round it. */
  f.put('goods', 0, 0.28, 5.2, 2.0, 0.56, 1.4, rgb(brand.palette.accent));
  f.put('goods', 0, 0.565, 5.2, 2.04, 0.02, 1.44, WHITE);
  for (const [u, d, su, sd] of [
    [0, 4.0, 3.0, 0.12],
    [0, 6.4, 3.0, 0.12],
    [-1.5, 5.2, 0.12, 2.5],
    [1.5, 5.2, 0.12, 2.5],
  ] as const) {
    f.put('darkMetal', u, 0.015, d, su, 0.03, sd);
  }
  f.put('goods', -1.5, 0.12, 4.6, 0.2, 0.18, 0.4, rgb(brand.palette.secondary));
  /* Giant blocks stacked in the window. */
  const tones = [brand.palette.primary, brand.palette.secondary, brand.palette.accent].map(rgb);
  for (let i = 0; i < 6; i += 1) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2;
    const across = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0;
    f.put(
      'goods',
      -f.w / 4 + across * 0.52,
      0.25 + row * 0.5,
      1.0,
      0.48,
      0.48,
      0.48,
      tones[(i + seed) % 3] ?? WHITE,
    );
  }
  for (let i = 0; i < 3; i += 1)
    f.put('goods', f.w / 4 - 0.4 + i * 0.4, 0.2, 0.9, 0.32, 0.4, 0.32, tones[i] ?? WHITE);
  f.mark({ kind: 'browse', u: 0.6, d: 3.6, du: 0, dd: 1 });
  f.mark({ kind: 'browse', u: -0.8, d: 6.9, du: 0, dd: -1 });
  /* The toy guide stands off the till's line, by the play table. */
  f.mark({ kind: 'staff', u: -2.1, d: 6.8, du: 1, dd: 0 });
  counter(f, 0.8, f.depth - 1.4, 2.0, brand);
};

const phones: Fit = (f, brand, seed) => {
  /* The lit phone wall across the back. */
  f.put('darkMetal', 0, 1.7, f.depth - 0.2, f.w - 1, 2.0, 0.1);
  for (let r = 0; r < 4; r += 1)
    for (let c = 0; c < 9; c += 1) {
      const u = -f.w / 2 + 1.0 + c * ((f.w - 2) / 8);
      f.put('goodsGlow', u, 1.0 + r * 0.45, f.depth - 0.26, 0.16, 0.3, 0.01, f.tone(c + r + seed));
    }
  for (const d of [3.0, 5.4]) {
    f.put('plaster', 0, 0.45, d, 3.0, 0.9, 0.9);
    for (let i = 0; i < 4; i += 1) {
      const u = -1.05 + i * 0.7;
      f.put('darkMetal', u, 0.92, d, 0.16, 0.02, 0.3);
      f.put('goodsGlow', u, 0.94, d, 0.14, 0.02, 0.27, f.tone(i + seed + 3));
      if (i % 2 === 1) f.mark({ kind: 'browse', u, d: d - 0.75, du: 0, dd: 1 });
    }
  }
  /* The repair bar, with stools. */
  const { barM, stoolM, footrestM } = REST.cutFor;
  f.put('steel', -f.w / 2 + 0.6, barM - 0.025, 7.6, 0.7, 0.05, 2.0);
  f.put(
    'goods',
    -f.w / 2 + 0.6,
    barM / 2 - 0.02,
    7.6,
    0.6,
    barM - 0.04,
    1.9,
    rgb(brand.palette.secondary),
  );
  f.mark({ kind: 'staff', u: -f.w / 2 + 0.35, d: 7.2, du: 1, dd: 0 });
  f.mark({ kind: 'seat', u: -f.w / 2 + 1.35, d: 7.6, du: -1, dd: 0, seatY: stoolM });
  f.put('darkMetal', -f.w / 2 + 1.35, stoolM / 2, 7.6, 0.06, stoolM - 0.04, 0.06);
  f.hoop('darkMetal', -f.w / 2 + 1.35, footrestM, 7.6, 0.17, 0.012);
  f.put(
    'goods',
    -f.w / 2 + 1.35,
    stoolM - 0.025,
    7.6,
    0.36,
    0.05,
    0.36,
    rgb(brand.palette.primary),
  );
  counter(f, f.w / 2 - 1.6, 7.2, 1.8, brand);
};

const jewellery: Fit = (f, brand, seed) => {
  const gold: Rgb = [1, 0.84, 0.48];
  const silver: Rgb = [0.92, 0.95, 1];
  const showcase = (u: number, d: number, i: number): void => {
    f.put('darkMetal', u, 0.45, d, 1.2, 0.9, 0.6);
    f.put('brass', u, 0.91, d, 1.24, 0.02, 0.64);
    f.put('glass', u, 1.06, d, 1.2, 0.28, 0.6);
    f.put('goodsGlow', u, 0.93, d, 1.0, 0.012, 0.42, i % 2 === 0 ? WARM : COOL);
    for (let k = 0; k < 5; k += 1)
      f.put('goodsGlow', u - 0.4 + k * 0.2, 0.96, d, 0.06, 0.04, 0.06, k % 2 === 0 ? gold : silver);
  };
  showcase(-f.w / 2 + 1.4, 1.0, 0);
  showcase(f.w / 2 - 1.4, 1.0, 1);
  for (const [u, d] of [
    [-1.2, 4.2],
    [1.2, 4.2],
    [-1.2, 6.2],
    [1.2, 6.2],
  ] as const) {
    showcase(u, d, seed + Math.round(d));
    f.mark({ kind: 'browse', u, d: d - 0.7, du: 0, dd: 1 });
  }
  /* Lit wall cabinets down both sides. */
  for (const side of [-1, 1]) {
    const u = side * (f.w / 2 - 0.35);
    f.put('darkMetal', u, 1.4, 5.6, 0.4, 2.2, 4.4);
    for (let r = 0; r < 4; r += 1)
      f.put(
        'goodsGlow',
        u - side * 0.18,
        0.7 + r * 0.45,
        5.6,
        0.02,
        0.03,
        4.2,
        r % 2 === 0 ? gold : WARM,
      );
  }
  f.put('goods', -f.w / 2 + 1.4, 0.24, 8.4, 0.9, 0.48, 0.6, [0.36, 0.14, 0.32]);
  f.put('steel', f.w / 2 - 0.62, 1.3, 8.3, 0.03, 1.8, 0.7);
  f.mark({ kind: 'staff', u: 0, d: 5.2, du: 0, dd: -1 });
  counter(f, 0.6, f.depth - 1.4, 1.8, brand);
};

const sports: Fit = (f, brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2 + 0.6, f.depth - 3.4, false, 5, seed);
  rail(f, f.w / 2 - 0.45, f.depth / 2 + 0.6, f.depth - 3.6, false, seed + 3);
  rail(f, -1.5, 5.6, 4.0, true, seed + 5);
  rail(f, 3.5, 5.6, 4.0, true, seed + 7);
  /* The running strip and a treadmill on it. */
  f.put('goods', 0, 0.005, 3.2, f.w - 3, 0.01, 0.9, rgb(brand.palette.primary));
  f.put('darkMetal', -3.0, 0.12, 3.2, 1.6, 0.24, 0.7);
  f.put('darkMetal', -2.3, 0.7, 3.2, 0.08, 1.2, 0.6);
  f.put('goodsGlow', -2.32, 1.25, 3.2, 0.02, 0.2, 0.4, rgb(brand.palette.accent));
  /* Bikes hung on the back wall: two wheels and a frame each. */
  for (let i = 0; i < 3; i += 1) {
    const u = 1.5 + i * 1.6;
    for (const du of [-0.42, 0.42]) {
      f.put('darkMetal', u + du, 2.3, f.depth - 0.3, 0.6, 0.04, 0.04);
      f.put('darkMetal', u + du, 2.3, f.depth - 0.3, 0.04, 0.6, 0.04);
    }
    f.put('goods', u, 2.45, f.depth - 0.3, 0.9, 0.06, 0.05, f.tone(i + seed));
  }
  mannequin(f, -f.w / 2 + 1.2, 0.9, seed);
  mannequin(f, f.w / 2 - 1.4, 0.9, seed + 1);
  f.mark({ kind: 'browse', u: -3.0, d: 3.2, du: 0, dd: 0.5 });
  f.mark({ kind: 'staff', u: 1.0, d: 4.4, du: 0, dd: -1 });
  counter(f, f.w / 2 - 3.4, f.depth - 1.5, 2.2, brand);
};

/** A wall of books: shelves of spines in blocks, coloured from the brand and the neutrals. */
function bookWall(
  f: Fitter,
  u: number,
  d: number,
  length: number,
  alongU: boolean,
  seed: number,
): void {
  const into = u > 0 ? -1 : 1;
  if (alongU) f.put('timber', u, 1.2, d, length, 2.4, 0.32);
  else f.put('timber', u, 1.2, d, 0.32, 2.4, length);
  for (let r = 0; r < 6; r += 1) {
    const y = 0.2 + r * 0.37;
    const count = Math.floor(length / 0.2);
    for (let i = 0; i < count; i += 1) {
      const t = -length / 2 + 0.1 + i * 0.2;
      const h = 0.2 + ((i * 3 + r + seed) % 3) * 0.035;
      const colour = f.tone(i * 7 + r * 3 + seed);
      if (alongU) f.put('goods', u + t, y + h / 2, d - 0.18, 0.18, h, 0.2, colour);
      else f.put('goods', u + into * 0.18, y + h / 2, d + t, 0.2, h, 0.18, colour);
    }
  }
  if (alongU) f.mark({ kind: 'browse', u: u + length / 4, d: d - 0.8, du: 0, dd: 1 });
  else f.mark({ kind: 'browse', u: u + into * 0.8, d, du: -into, dd: 0 });
}

const books: Fit = (f, brand, seed) => {
  bookWall(f, -f.w / 2 + 0.2, f.depth / 2 + 0.6, f.depth - 3.2, false, seed);
  bookWall(f, f.w / 2 - 0.2, f.depth / 2 + 0.6, f.depth - 3.2, false, seed + 4);
  bookWall(f, 0, f.depth - 0.2, f.w - 1.2, true, seed + 8);
  stackTable(f, -1.0, 3.4, seed);
  stackTable(f, 1.2, 5.6, seed + 3);
  /* A reading chair in the corner. */
  const { cushionM, kneeM } = REST.seat.cut;
  f.put(
    'goods',
    -f.w / 2 + 1.4,
    cushionM / 2,
    7.93,
    0.8,
    cushionM,
    0.54,
    rgb(brand.palette.secondary),
  );
  f.put('goods', -f.w / 2 + 1.4, 0.33, 8.15, 0.8, 0.66, 0.14, rgb(brand.palette.secondary));
  f.mark({ kind: 'seat', u: -f.w / 2 + 1.4, d: 7.66 + kneeM, du: 0, dd: -1, seatY: cushionM });
  f.mark({ kind: 'staff', u: 1.8, d: 3.8, du: -1, dd: 0 });
  counter(f, 1.2, 1.7, 1.8, brand);
};

const pharmacy: Fit = (f, brand, seed) => {
  shelving(f, -f.w / 2 + 0.3, f.depth / 2, f.depth - 4, false, 5, seed);
  shelving(f, f.w / 2 - 0.3, f.depth / 2, f.depth - 4, false, 5, seed + 2);
  shelving(f, -0.9, 4.2, 2.6, false, 3, seed + 4);
  shelving(f, 0.9, 4.2, 2.6, false, 3, seed + 5);
  /* The dispensary across the back, white shelves behind it, the lit cross over it. */
  f.put('plaster', 0, 0.5, f.depth - 1.8, f.w - 1.6, 1.0, 0.6);
  f.put('stone', 0, 1.02, f.depth - 1.8, f.w - 1.5, 0.04, 0.66);
  f.put('plaster', 0, 1.3, f.depth - 0.3, f.w - 1, 2.6, 0.4);
  for (let r = 0; r < 4; r += 1)
    f.put('goods', 0, 0.6 + r * 0.5, f.depth - 0.52, f.w - 1.4, 0.18, 0.1, f.tone(r + seed));
  f.put('goodsGlow', 0, 3.05, f.depth - 0.52, 0.5, 0.16, 0.02, [0.3, 0.85, 0.45]);
  f.put('goodsGlow', 0, 3.05, f.depth - 0.52, 0.16, 0.5, 0.02, [0.3, 0.85, 0.45]);
  f.mark({ kind: 'staff', u: -1.2, d: f.depth - 1.1, du: 0, dd: -1 });
  f.mark({ kind: 'browse', u: 0, d: 2.6, du: 0, dd: 1 });
  counter(f, 1.4, 1.6, 1.6, brand);
};

const fashion: Fit = (f, brand, seed) => {
  const wide = f.w > 9;
  rail(f, f.w / 2 - 0.45, f.depth / 2 + 0.3, f.depth - 3.6, false, seed);
  rail(f, wide ? -2.5 : -1.2, 4.8, wide ? 4.0 : 2.4, true, seed + 4);
  if (wide) rail(f, 2.5, 6.6, 4.0, true, seed + 6);
  stackTable(f, wide ? 2.6 : 1.0, 3.2, seed);
  mannequin(f, -f.w / 2 + 1.0, 0.9, seed);
  mannequin(f, f.w / 2 - 1.0, 0.9, seed + 1);
  if (wide) mannequin(f, -f.w / 2 + 2.0, 1.1, seed + 2);
  /* Three fitting rooms in the back corner, curtains in the brand's colour. */
  const curtain = rgb(brand.palette.secondary);
  for (let i = 0; i < 3; i += 1) {
    const u = -f.w / 2 + 0.7 + i * 1.1;
    f.put('plaster', u - 0.55, 1.1, f.depth - 0.85, 0.06, 2.2, 1.5);
    f.put('goods', u, 1.15, f.depth - 1.62, 1.0, 1.9, 0.03, curtain);
    f.put('steel', u, 2.15, f.depth - 1.62, 1.04, 0.03, 0.03);
  }
  f.put('plaster', -f.w / 2 + 3.5, 1.1, f.depth - 0.85, 0.06, 2.2, 1.5);
  f.put('steel', -f.w / 2 + 4.0, 1.2, f.depth - 0.25, 0.7, 1.9, 0.02);
  f.mark({ kind: 'staff', u: -f.w / 2 + 2.0, d: f.depth - 2.4, du: 1, dd: 0 });
  f.mark({ kind: 'staff', u: f.w / 4, d: 5.6, du: 0, dd: -1 });
  counter(f, f.w / 2 - 2.0, f.depth - 1.6, 1.8, brand);
};

/**
 * The corner shop: a lit wall of drinks fridges down one side, two short
 * snack gondolas, the counter by the door with the coffee machine and the
 * hot cabinet, a paper stand, an ice chest, baskets and a bin.
 */
const convenience: Fit = (f, brand, seed) => {
  const half = f.w / 2;
  /* The fridge wall: five glass doors, lit, bottles in rows behind each. */
  const doors = 5;
  const run = f.depth - 2.4;
  f.put('darkMetal', half - 0.45, 1.1, 1.6 + run / 2, 0.7, 2.2, run);
  for (let k = 0; k < doors; k += 1) {
    const d = 1.6 + (k + 0.5) * (run / doors);
    f.card('goodsGlow', half - 0.81, 1.15, d, run / doors - 0.08, 1.9, -1, 0, COOL);
    for (let r = 0; r < 5; r += 1)
      for (let b = 0; b < 4; b += 1)
        f.put(
          'goods',
          half - 0.78,
          0.35 + r * 0.38,
          d - 0.36 + b * 0.24,
          0.04,
          0.26,
          0.08,
          f.tone(r * 4 + b + k + seed),
        );
    f.put('steel', half - 0.83, 1.15, d + run / doors / 2 - 0.08, 0.03, 0.6, 0.03);
  }
  /* Two short snack gondolas. */
  gondola(f, -0.7, 5.2, 3.0, seed);
  gondola(f, -2.3, 5.2, 3.0, seed + 5);
  /* The counter by the door, the coffee machine and hot cabinet behind, the paper stand in front. */
  counter(f, -half + 1.4, 1.4, 1.8, brand);
  f.put('darkMetal', -half + 0.5, 1.25, 1.2, 0.45, 0.5, 0.4);
  f.card('goodsGlow', -half + 0.73, 1.3, 1.2, 0.3, 0.2, 1, 0, WARM);
  f.put('glass', -half + 0.5, 1.2, 2.0, 0.45, 0.35, 0.5);
  for (let k = 0; k < 3; k += 1)
    f.ball('goods', -half + 0.5, 1.1, 1.85 + k * 0.15, 0.06, 0.7, [0.8, 0.55, 0.28]);
  /* The paper stand against the side wall past the counter, out of the walk from the door to the till. */
  for (let k = 0; k < 4; k += 1)
    f.put('goods', -half + 0.45, 0.3 + k * 0.22, 3.0, 0.3, 0.02, 0.5, f.tone(k + 7));
  f.put('darkMetal', -half + 0.28, 0.5, 3.0, 0.03, 1.0, 0.55);
  /* The ice chest, the baskets and the bin by the door. */
  f.put('goods', 1.4, 0.4, 0.8, 1.0, 0.8, 0.6, WHITE);
  f.card('goodsGlow', 1.4, 0.45, 0.495, 0.6, 0.2, 0, -1, COOL);
  basketStack(f, 2.6, 0.7, RED);
  bins(f, half - 0.9, 0.5);
  /* Lit category boards over the aisles. */
  for (const u of [-0.7, -2.3])
    f.card('goodsGlow', u, 2.7, 3.6, 0.9, 0.22, 0, -1, rgb(brand.palette.primary));
  f.mark({ kind: 'staff', u: -half + 1.4, d: 0.8, du: 0, dd: 1 });
  f.mark({ kind: 'browse', u: half - 1.4, d: 3.5, du: 1, dd: 0 });
  f.mark({ kind: 'browse', u: 0.2, d: 5.2, du: -1, dd: 0 });
};

/** The convenience fit, for every corner shop in a mall: `shopFit.ts` takes it by category. */
export { convenience as convenienceFit };

export const SPECIAL_FITS: Readonly<Record<MallFitId, Fit>> = {
  supermarket,
  toys,
  phones,
  jewellery,
  sports,
  books,
  pharmacy,
  fashion,
};
