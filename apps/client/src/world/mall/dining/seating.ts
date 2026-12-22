/**
 * Every restaurant's own seats. Each is built at its seat's middle, facing
 * the way its sitter faces, with the crowd's seat mark on it. No two
 * restaurants sit on the same thing (`content/mall/restaurants.ts`).
 */

import type { SeatingKind } from '@roomate/content';
import { rgb } from '../fitKit.ts';
import { N, type Piece } from './cols.ts';

const CHAIR_Y = 0.46;
const STOOL_Y = 0.74;

/** A red vinyl booth bench for two, high back, piped edges and a chrome kick. */
const dinerBooth: Piece = (p, c) => {
  const w = 1.3;
  p.box('goods', 0, 0.22, 0, w, 0.44, 0.5, c.seatTrim);
  p.soft('goods', 0, 0.49, 0.02, w - 0.02, 0.12, 0.52, 0.05, c.seat);
  /* Two padded back cushions, channel-stitched down the middle of each. */
  for (const x of [-0.33, 0.33])
    p.soft('goods', x, 0.86, -0.25, w / 2 - 0.03, 0.74, 0.16, 0.06, c.seat);
  p.box('goods', 0, 0.86, -0.29, w, 0.8, 0.1, c.seat);
  /* Rolled top and the pale piping that makes it a booth and not a sofa. */
  p.soft('goods', 0, 1.28, -0.27, w + 0.02, 0.07, 0.18, 0.03, c.seatTrim);
  for (const x of [-0.33, 0.33]) p.box('goods', x, 0.86, -0.19, 0.03, 0.7, 0.02, c.seatTrim);
  p.box('steel', 0, 0.05, 0.25, w, 0.1, 0.02);
  for (const x of [-0.33, 0.33]) p.seat(x, 0.02, CHAIR_Y);
};

/** A chrome counter stool: pedestal, foot ring, a fat round seat with a piped edge. */
const swivelStool: Piece = (p, c) => {
  p.cyl('steel', 0, 0, 0, 0.2, 0.03, undefined, 0.18, 14);
  p.cyl('steel', 0, 0.03, 0, 0.035, 0.64);
  p.hoop('steel', 0, 0.3, 0, 0.17, 0.012);
  p.cyl('goods', 0, 0.66, 0, 0.19, 0.09, c.seat, 0.19, 16);
  p.hoop('goods', 0, 0.75, 0, 0.19, 0.012, c.seatTrim);
  p.seat(0, 0, STOOL_Y + 0.02);
};

/** A square timber stool, four splayed legs and a low rail: the noodle bar's. */
const timberStool: Piece = (p, c) => {
  p.soft('goods', 0, 0.71, 0, 0.36, 0.045, 0.36, 0.02, c.seat);
  for (const x of [-0.14, 0.14])
    for (const z of [-0.14, 0.14]) p.box('goods', x, 0.35, z, 0.04, 0.7, 0.04, c.seat);
  p.box('goods', 0, 0.22, 0.14, 0.28, 0.03, 0.03, c.seat);
  p.box('goods', 0, 0.22, -0.14, 0.28, 0.03, 0.03, c.seat);
  p.soft('goods', 0, 0.745, 0, 0.3, 0.03, 0.3, 0.014, c.seatTrim);
  p.seat(0, 0, STOOL_Y);
};

/** A bentwood chair: round seat, a bent hoop under it, four legs, a curved two-post back. */
const bentwoodChair: Piece = (p, c) => {
  p.cyl('goods', 0, 0.43, 0, 0.21, 0.04, c.seat, 0.21, 18);
  p.hoop('goods', 0, 0.42, 0, 0.21, 0.014, c.seat);
  p.hoop('goods', 0, 0.2, 0, 0.17, 0.011, c.seat);
  for (const [x, z] of [
    [0.15, 0.14],
    [-0.15, 0.14],
    [0.13, -0.15],
    [-0.13, -0.15],
  ] as const)
    p.cyl('goods', x, 0, z, 0.016, 0.43, c.seat, 0.016, 6);
  for (const x of [-0.15, 0.15]) p.box('goods', x, 0.66, -0.2, 0.025, 0.48, 0.025, c.seat);
  p.box('goods', 0, 0.84, -0.21, 0.34, 0.08, 0.03, c.seat);
  p.box('goods', 0, 0.64, -0.21, 0.3, 0.025, 0.02, c.seat);
  p.seat(0, 0, CHAIR_Y);
};

/**
 * No two alike: which chair a cafe seat gets comes from where it stands, so
 * the same table is always the same mix. A spindle back in green, a painted
 * ladder back, a cane seat, a fat upholstered one in rust.
 */
const mismatchedChairs: Piece = (p, c) => {
  const which = Math.abs(Math.round(p.u * 7 + p.d * 13)) % 4;
  const legs = (colour: typeof c.seat): void => {
    for (const x of [-0.17, 0.17])
      for (const z of [-0.17, 0.17]) p.box('goods', x, 0.21, z, 0.035, 0.42, 0.035, colour);
  };
  if (which === 0) {
    /* Spindle back, painted green. */
    p.box('goods', 0, 0.44, 0, 0.42, 0.04, 0.4, c.seat);
    legs(c.seat);
    p.box('goods', 0, 0.9, -0.2, 0.42, 0.05, 0.04, c.seat);
    for (let i = 0; i < 5; i += 1)
      p.box('goods', -0.16 + i * 0.08, 0.68, -0.2, 0.018, 0.44, 0.018, c.seat);
  } else if (which === 1) {
    /* Ladder back in raw timber. */
    p.box('goods', 0, 0.44, 0, 0.4, 0.04, 0.4, c.wood);
    legs(c.wood);
    for (const x of [-0.17, 0.17]) p.box('goods', x, 0.7, -0.19, 0.035, 0.56, 0.035, c.wood);
    for (const y of [0.62, 0.76, 0.9]) p.box('goods', 0, y, -0.19, 0.34, 0.05, 0.02, c.wood);
  } else if (which === 2) {
    /* Black frame, cane seat and a round back. */
    p.box('goods', 0, 0.44, 0, 0.42, 0.03, 0.42, rgb('#c9a86b'));
    legs(N.black);
    for (const x of [-0.17, 0.17]) p.box('goods', x, 0.6, -0.19, 0.03, 0.32, 0.03, N.black);
    p.panel('goods', 0, 0.82, -0.2, 0.4, 0.2, 0.03, N.black);
    p.panel('goods', 0, 0.82, -0.19, 0.32, 0.13, 0.02, rgb('#c9a86b'));
  } else {
    /* Fat upholstered tub in rust. */
    p.soft('goods', 0, 0.22, 0, 0.5, 0.44, 0.48, 0.07, c.seatTrim);
    p.soft('goods', 0, 0.72, -0.21, 0.5, 0.56, 0.12, 0.05, c.seatTrim);
    for (const x of [-0.23, 0.23]) p.soft('goods', x, 0.58, 0, 0.08, 0.3, 0.46, 0.035, c.seatTrim);
  }
  p.seat(0, 0, CHAIR_Y);
};

/** A velvet wall banquette for three, deep-buttoned back in panels, a dark plinth. */
const velvetBanquette: Piece = (p, c) => {
  const w = 2.4;
  p.box('goods', 0, 0.08, 0, w, 0.16, 0.56, c.wood);
  p.soft('goods', 0, 0.33, 0.02, w, 0.3, 0.56, 0.06, c.seat);
  for (let i = 0; i < 4; i += 1) {
    p.soft('goods', -w / 2 + 0.3 + i * 0.6, 0.82, -0.25, 0.57, 0.7, 0.16, 0.07, c.seat);
    p.ball('brass', -w / 2 + 0.3 + i * 0.6, 0.84, -0.17, 0.012);
  }
  p.box('brass', 0, 1.2, -0.28, w, 0.03, 0.06);
  for (const x of [-0.8, 0, 0.8]) p.seat(x, 0.04, CHAIR_Y);
};

/** A dining armchair: tub back, padded arms, slim tapered legs in dark timber. */
const diningArmchair: Piece = (p, c) => {
  for (const x of [-0.2, 0.2])
    for (const z of [-0.18, 0.18]) p.cyl('goods', x, 0, z, 0.02, 0.4, c.wood, 0.014, 6);
  p.soft('goods', 0, 0.44, 0, 0.5, 0.12, 0.48, 0.05, c.seat);
  p.soft('goods', 0, 0.72, -0.22, 0.54, 0.52, 0.1, 0.045, c.seat);
  for (const x of [-0.25, 0.25]) p.soft('goods', x, 0.62, -0.04, 0.08, 0.26, 0.42, 0.035, c.seat);
  p.box('brass', 0, 0.39, 0.24, 0.46, 0.015, 0.01);
  p.seat(0, 0, CHAIR_Y);
};

/** A steel-framed high stool with a timber saddle and a foot bar. */
const steelHighStool: Piece = (p, c) => {
  for (const x of [-0.15, 0.15])
    for (const z of [-0.15, 0.15]) p.box('darkMetal', x, 0.37, z, 0.025, 0.74, 0.025);
  p.box('darkMetal', 0, 0.26, 0.15, 0.3, 0.025, 0.025);
  p.box('darkMetal', 0.15, 0.26, 0, 0.025, 0.025, 0.3);
  p.soft('goods', 0, 0.76, 0, 0.38, 0.05, 0.34, 0.022, c.seat);
  p.soft('goods', 0, 0.795, -0.03, 0.3, 0.025, 0.24, 0.012, c.seatTrim);
  p.seat(0, 0, STOOL_Y + 0.04);
};

/** A blue wire bistro chair: open frame, a dished seat, a hoop back. */
const wireChair: Piece = (p, c) => {
  p.cyl('goods', 0, 0.43, 0, 0.2, 0.025, c.seat, 0.21, 16);
  for (const [x, z] of [
    [0.16, 0.15],
    [-0.16, 0.15],
    [0.16, -0.15],
    [-0.16, -0.15],
  ] as const)
    p.box('goods', x, 0.215, z, 0.016, 0.43, 0.016, c.seat);
  p.box('goods', 0, 0.2, 0, 0.32, 0.012, 0.012, c.seat);
  for (const x of [-0.17, 0.17]) p.box('goods', x, 0.66, -0.17, 0.016, 0.46, 0.016, c.seat);
  for (const y of [0.62, 0.74, 0.86]) p.box('goods', 0, y, -0.17, 0.34, 0.014, 0.014, c.seat);
  p.seat(0, 0, CHAIR_Y);
};

/** A moulded bucket seat on one stem, fixed to the floor: the fried chicken pod's. */
const bucketPod: Piece = (p, c) => {
  p.cyl('darkMetal', 0, 0, 0, 0.12, 0.02, undefined, 0.12, 10);
  p.cyl('darkMetal', 0, 0.02, 0, 0.03, 0.4);
  p.ball('goods', 0, 0.46, 0, 0.24, 0.32, c.seat);
  p.soft('goods', 0, 0.66, -0.17, 0.44, 0.42, 0.08, 0.04, c.seat);
  p.soft('goods', 0, 0.88, -0.17, 0.32, 0.07, 0.08, 0.03, c.seatTrim);
  p.seat(0, 0, CHAIR_Y);
};

/** A long timber bench for three, on black steel trestles. */
const communalBench: Piece = (p, c) => {
  const w = 2.4;
  p.soft('goods', 0, 0.44, 0, w, 0.06, 0.34, 0.02, c.seat);
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) {
    p.box('darkMetal', x, 0.21, 0, 0.04, 0.42, 0.3);
    p.box('darkMetal', x, 0.02, 0, 0.06, 0.04, 0.34);
  }
  for (const x of [-0.8, 0, 0.8]) p.seat(x, 0, CHAIR_Y);
};

/** A soft cube stool in pastel vinyl with a contrasting welt. */
const cubeStool: Piece = (p, c) => {
  const which = Math.abs(Math.round(p.u * 5 + p.d * 3)) % 2;
  const colour = which === 0 ? c.seat : c.seatTrim;
  p.soft('goods', 0, 0.22, 0, 0.42, 0.42, 0.42, 0.07, colour);
  p.soft('goods', 0, 0.425, 0, 0.43, 0.035, 0.43, 0.016, which === 0 ? c.seatTrim : c.seat);
  p.seat(0, 0, CHAIR_Y - 0.02);
};

/** A stool made of a fruit crate on its end, with a cushion. */
const crateStool: Piece = (p, c) => {
  for (const x of [-0.2, 0.2]) p.box('goods', x, 0.24, 0, 0.03, 0.48, 0.34, c.seat);
  for (const y of [0.08, 0.24, 0.4]) {
    p.box('goods', 0, y, 0.16, 0.38, 0.08, 0.02, c.seat);
    p.box('goods', 0, y, -0.16, 0.38, 0.08, 0.02, c.seat);
  }
  p.box('goods', 0, 0.47, 0, 0.42, 0.03, 0.36, c.seat);
  p.soft('goods', 0, 0.51, 0, 0.38, 0.06, 0.32, 0.028, c.seatTrim);
  p.seat(0, 0, CHAIR_Y + 0.04);
};

/** An ice cream parlour chair: twisted wire legs, a pink pad, a heart-ish back of two loops. */
const parlourChair: Piece = (p, c) => {
  for (const [x, z] of [
    [0.15, 0.14],
    [-0.15, 0.14],
    [0.15, -0.15],
    [-0.15, -0.15],
  ] as const)
    p.cyl('goods', x, 0, z, 0.012, 0.44, c.seatTrim, 0.012, 6);
  p.cyl('goods', 0, 0.44, 0, 0.2, 0.05, c.seat, 0.2, 16);
  /* The back: two loops side by side, a heart where they meet. */
  for (const x of [-0.08, 0.08]) {
    p.panel('goods', x, 0.8, -0.18, 0.18, 0.2, 0.02, c.seatTrim);
    p.panel('goods', x, 0.8, -0.175, 0.12, 0.13, 0.02, c.top);
  }
  for (const x of [-0.15, 0.15]) p.box('goods', x, 0.6, -0.17, 0.014, 0.32, 0.014, c.seatTrim);
  p.seat(0, 0, CHAIR_Y);
};

/** The height each is built with its seat at, before it is brought down to the cut (`loweredFitter`). */
export const SEAT_MADE: Readonly<Record<SeatingKind, number>> = {
  'diner-booth': CHAIR_Y,
  'swivel-stool': STOOL_Y + 0.02,
  'timber-stool': STOOL_Y,
  'bentwood-chair': CHAIR_Y,
  'mismatched-chairs': CHAIR_Y,
  'velvet-banquette': CHAIR_Y,
  'dining-armchair': CHAIR_Y,
  'steel-high-stool': STOOL_Y + 0.04,
  'wire-chair': CHAIR_Y,
  'bucket-pod': CHAIR_Y,
  'communal-bench': CHAIR_Y,
  'cube-stool': CHAIR_Y - 0.02,
  'crate-stool': CHAIR_Y + 0.04,
  'parlour-chair': CHAIR_Y,
};

export const SEATING: Readonly<Record<SeatingKind, Piece>> = {
  'diner-booth': dinerBooth,
  'swivel-stool': swivelStool,
  'timber-stool': timberStool,
  'bentwood-chair': bentwoodChair,
  'mismatched-chairs': mismatchedChairs,
  'velvet-banquette': velvetBanquette,
  'dining-armchair': diningArmchair,
  'steel-high-stool': steelHighStool,
  'wire-chair': wireChair,
  'bucket-pod': bucketPod,
  'communal-bench': communalBench,
  'cube-stool': cubeStool,
  'crate-stool': crateStool,
  'parlour-chair': parlourChair,
};
