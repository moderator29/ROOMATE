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

import type { Brand, MallFitId } from '@roomate/content';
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

/** One double-sided gondola running in from the glass, packed with goods both faces. */
function gondola(f: Fitter, u: number, d: number, length: number, seed: number): void {
  f.put('darkMetal', u, 0.75, d, 0.12, 1.5, length);
  f.put('steel', u, 1.56, d, 0.9, 0.04, length);
  for (const side of [-1, 1]) {
    for (let r = 0; r < 4; r += 1) {
      const y = 0.18 + r * 0.38;
      f.put('steel', u + side * 0.25, y, d, 0.4, 0.02, length);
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
  f.mark({ kind: 'till', u: u + 0.62, d: d + 0.4, du: -1, dd: 0 });
  f.mark({ kind: 'queue', u: u - 0.62, d: d + 0.1, du: 0, dd: 1, faceU: 0, faceD: -1 });
}

/** A trolley, wire basket on a frame. */
function trolley(f: Fitter, u: number, d: number, colour: Rgb): void {
  f.put('steel', u, 0.62, d, 0.52, 0.42, 0.8);
  f.put('goods', u, 0.86, d - 0.42, 0.5, 0.06, 0.06, colour);
  f.put('darkMetal', u, 0.2, d, 0.46, 0.04, 0.72);
  for (const su of [-0.2, 0.2])
    for (const sd of [-0.32, 0.32]) f.put('darkMetal', u + su, 0.06, d + sd, 0.05, 0.12, 0.05);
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
  f.mark({ kind: 'staff', u: 0, d: 4.6, du: 0, dd: -1 });
  /* Nine aisles. */
  for (let i = 0; i < 9; i += 1) {
    const u = -half + 2.4 + i * ((f.w - 4.8) / 8);
    gondola(f, u, 6.5, 4.0, seed + i * 3);
    f.put('goodsGlow', u + 1.2, 3.1, 5.0, 0.5, 0.3, 0.03, rgb(brand.palette.primary));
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
  f.put('steel', -f.w / 2 + 0.6, 1.0, 7.6, 0.7, 0.05, 2.0);
  f.put('goods', -f.w / 2 + 0.6, 0.5, 7.6, 0.6, 1.0, 1.9, rgb(brand.palette.secondary));
  f.mark({ kind: 'staff', u: -f.w / 2 + 0.35, d: 7.2, du: 1, dd: 0 });
  f.mark({ kind: 'seat', u: -f.w / 2 + 1.35, d: 7.6, du: -1, dd: 0, seatY: 0.7 });
  f.put('darkMetal', -f.w / 2 + 1.35, 0.35, 7.6, 0.06, 0.7, 0.06);
  f.put('goods', -f.w / 2 + 1.35, 0.7, 7.6, 0.36, 0.05, 0.36, rgb(brand.palette.primary));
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
  f.put('goods', -f.w / 2 + 1.4, 0.24, 7.8, 0.8, 0.48, 0.8, rgb(brand.palette.secondary));
  f.put('goods', -f.w / 2 + 1.4, 0.6, 8.15, 0.8, 0.7, 0.14, rgb(brand.palette.secondary));
  f.mark({ kind: 'seat', u: -f.w / 2 + 1.4, d: 7.75, du: 0, dd: -1, seatY: 0.48 });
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
