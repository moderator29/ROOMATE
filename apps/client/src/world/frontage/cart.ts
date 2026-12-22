/**
 * A shop's own cart against its wall, where the shop has no window to serve
 * through (`STREET_COUNTER`): planks in its colours on two wheels, a striped
 * cloth down the front, and its trade laid out on top. Local metres: x along
 * the front, z out to the road.
 */

import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three';
import type { BuiltPlace } from './plan.ts';
import type { Parts } from './frontageParts.ts';

/** What a cart sells, for what is on it. */
export type CartTrade = 'hardware' | 'homeware' | 'homes';

/** The worktop's height: the market's own. */
const TOP_M = 0.78;
const WHEEL_M = 0.17;
const SNOW = '#eef2f6';
const TIMBER = '#8a6136';
const IRON = '#3a3f44';
const TIN = '#a9b0b6';
const BRASS = '#d9a441';

/** Cloth stripes across the front. */
const STRIPES = 6;

export function cart(
  p: Parts,
  { width, depth, colours, trade }: NonNullable<BuiltPlace['cart']>,
  winter: boolean,
  fine: boolean,
): void {
  const [main, trim] = colours;
  const low = WHEEL_M + 0.03;
  p.box(main, [0, (low + TOP_M) / 2, 0], [width - 0.08, TOP_M - low, depth - 0.1]);
  p.box(TIMBER, [0, TOP_M - 0.02, 0], [width, 0.05, depth]);
  /* The cloth hangs over the edge, a stripe of each colour. */
  const stripe = width / STRIPES;
  for (let i = 0; i < STRIPES; i += 1)
    p.box(
      i % 2 === 0 ? trim : '#f3ead9',
      [(i + 0.5) * stripe - width / 2, TOP_M - 0.1, depth / 2 + 0.008],
      [stripe, i % 2 === 0 ? 0.2 : 0.16, 0.014],
    );
  for (const side of [-1, 1] as const) {
    const at = [side * (width / 2 - 0.16), WHEEL_M, depth / 2 - 0.02] as const;
    p.put(new CylinderGeometry(WHEEL_M, WHEEL_M, 0.05, fine ? 16 : 8), IRON, at, [
      Math.PI / 2,
      0,
      0,
    ]);
    if (fine)
      p.put(new CylinderGeometry(WHEEL_M * 0.72, WHEEL_M * 0.72, 0.056, 16), TIMBER, at, [
        Math.PI / 2,
        0,
        0,
      ]).put(new CylinderGeometry(0.035, 0.035, 0.07, 8), BRASS, at, [Math.PI / 2, 0, 0]);
  }
  if (trade === 'hardware') hardware(p, width, trim, fine);
  else if (trade === 'homeware') homeware(p, width, main, trim, fine);
  else homes(p, width, main, trim, fine);
  if (winter) p.box(SNOW, [0, TOP_M + 0.012, depth / 2 - 0.05], [width - 0.04, 0.02, 0.07]);
}

/** Nails in one bucket, a brush in the other, and paint in tins. */
function hardware(p: Parts, width: number, trim: string, fine: boolean): void {
  const sides = fine ? 14 : 7;
  const bucket = (x: number, z: number, r: number): void => {
    p.put(new CylinderGeometry(r, r * 0.78, r * 1.7, sides), TIN, [x, TOP_M + r * 0.85, z]);
    p.put(new CylinderGeometry(r * 0.9, r * 0.9, 0.012, sides), IRON, [x, TOP_M + r * 1.7, z]);
  };
  bucket(-width * 0.3, 0.02, 0.12);
  bucket(-width * 0.02, -0.08, 0.1);
  for (let i = 0; i < (fine ? 11 : 4); i += 1) {
    const turn = i * 2.4;
    const lean = 0.25 + (i % 3) * 0.12;
    const at = [
      -width * 0.3 + Math.cos(turn) * 0.05,
      TOP_M + 0.24,
      0.02 + Math.sin(turn) * 0.05,
    ] as const;
    p.put(new CylinderGeometry(0.008, 0.004, 0.12, 5), TIN, at, [
      Math.sin(turn) * lean,
      0,
      -Math.cos(turn) * lean,
    ]);
  }
  /* The brush, handle up. */
  p.post(TIMBER, [-width * 0.02, TOP_M + 0.12, -0.08], 0.016, 0.34, 6);
  p.box(trim, [-width * 0.02, TOP_M + 0.48, -0.08], [0.13, 0.07, 0.05]);
  /* A hammer laid across the front, where a paw finds it. */
  p.put(
    new CylinderGeometry(0.014, 0.018, 0.26, 6),
    TIMBER,
    [0.02, TOP_M + 0.035, 0.16],
    [0, 0, Math.PI / 2],
  );
  p.box(IRON, [0.15, TOP_M + 0.04, 0.16], [0.045, 0.05, 0.13]);
  for (const [i, colour] of ['#c8553d', '#2f6f8f', '#e0b23c'].entries()) {
    const at = [width * 0.3 + (i === 2 ? 0 : i * 0.13 - 0.065), i === 2 ? 0.13 : 0, -0.06] as const;
    p.post(TIN, [at[0], TOP_M + at[1] + 0.005, at[2]], 0.058, 0.12, sides);
    p.post(colour, [at[0], TOP_M + at[1] + 0.03, at[2]], 0.06, 0.07, sides);
  }
}

/** A lamp that is on, blankets by the pile, and a vase nobody asked for. */
function homeware(p: Parts, width: number, main: string, trim: string, fine: boolean): void {
  const sides = fine ? 14 : 7;
  for (const [i, colour] of [trim, '#e9ddc6', main, '#c98b6b'].entries())
    p.box(colour, [-width * 0.26, TOP_M + 0.035 + i * 0.05, -0.02], [0.3 - i * 0.012, 0.045, 0.3]);
  p.post(BRASS, [width * 0.04, TOP_M, -0.06], 0.07, 0.02, sides);
  p.post(BRASS, [width * 0.04, TOP_M, -0.06], 0.012, 0.26, 6);
  p.put(
    new CylinderGeometry(0.06, 0.12, 0.15, sides, 1, true),
    '#f6d48a',
    [width * 0.04, TOP_M + 0.31, -0.06],
    [0, 0, 0],
    true,
  );
  p.put(new SphereGeometry(0.075, sides, fine ? 8 : 5), '#3f7f86', [
    width * 0.3,
    TOP_M + 0.07,
    -0.04,
  ]);
  p.post('#3f7f86', [width * 0.3, TOP_M + 0.12, -0.04], 0.03, 0.12, sides);
  for (let i = 0; i < 3; i += 1)
    p.put(
      new CylinderGeometry(0.034, 0.03, 0.07, sides),
      ['#f4efe6', '#d86f5b', '#f4efe6'][i] ?? trim,
      [width * 0.12 + i * 0.09, TOP_M + 0.04, 0.16],
    );
}

/** Homes in miniature, one with a flag in it, and the keys on their board. */
function homes(p: Parts, width: number, main: string, trim: string, fine: boolean): void {
  const house = (x: number, z: number, w: number, wall: string, roof: string): void => {
    p.box(wall, [x, TOP_M + w * 0.4, z], [w, w * 0.8, w * 0.8]);
    p.put(
      new ConeGeometry(w * 0.82, w * 0.5, 4),
      roof,
      [x, TOP_M + w * 1.05, z],
      [0, Math.PI / 4, 0],
    );
    p.box('#4a3527', [x, TOP_M + w * 0.2, z + w * 0.41], [w * 0.22, w * 0.4, 0.01]);
    if (fine)
      for (const side of [-1, 1] as const)
        p.box(
          '#ffe2a0',
          [x + side * w * 0.3, TOP_M + w * 0.5, z + w * 0.41],
          [w * 0.18, w * 0.2, 0.01],
          true,
        );
  };
  house(-width * 0.3, 0, 0.2, '#f1e6d2', main);
  house(-width * 0.02, -0.06, 0.15, trim, '#5d6b78');
  p.post(IRON, [-width * 0.3, TOP_M + 0.3, 0], 0.006, 0.16, 5);
  p.box('#d8463a', [-width * 0.3 + 0.045, TOP_M + 0.43, 0], [0.09, 0.05, 0.006]);
  /* The key board, leant back a little. */
  p.box(TIMBER, [width * 0.28, TOP_M + 0.17, -0.12], [0.3, 0.32, 0.025]);
  for (let i = 0; i < 6; i += 1) {
    const x = width * 0.28 - 0.09 + (i % 3) * 0.09;
    const y = TOP_M + 0.25 - Math.floor(i / 3) * 0.14;
    p.put(new IcosahedronGeometry(0.02, fine ? 1 : 0), BRASS, [x, y, -0.1]);
    p.box(BRASS, [x, y - 0.045, -0.1], [0.01, 0.07, 0.01]);
  }
  p.box('#f7f3ea', [width * 0.05, TOP_M + 0.02, 0.16], [0.22, 0.03, 0.14]);
}
