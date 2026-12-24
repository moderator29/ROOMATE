/**
 * Every restaurant's own tables, built at the table's middle. They are drawn
 * in a person's sizes, `DRAWN_TOP` up, and cut by the one rule as they are set
 * down; `tableTop` says how high that leaves one, so the tableware sits on it.
 */

import { REST, topCut, type TableKind } from '@roomate/content';
import type { Fitter } from '../fitKit.ts';
import { N, type Cols, type Piece } from './cols.ts';
import { cutFitter } from './cutFitter.ts';
import { Place, type Facing } from './place.ts';

const DRAWN_TOP: Readonly<Record<TableKind, number>> = {
  'diner-laminate': 0.76,
  'noodle-ledge': 1.04,
  'checked-cloth-square': 0.76,
  'mismatched-tables': 0.75,
  'white-cloth-round': 0.77,
  'standing-ledge': 1.1,
  'marble-round': 0.75,
  'pod-table': 0.74,
  'communal-table': 0.77,
  'pedestal-mini': 0.7,
  'fruit-ledge': 0.74,
  'parlour-marble': 0.73,
};

/** The ledges a high stool or nothing at all stands at. */
const LEDGES: readonly TableKind[] = ['noodle-ledge', 'standing-ledge'];

/** How high a table's top is in the room. */
export function tableTop(kind: TableKind): number {
  return LEDGES.includes(kind) ? REST.cutFor.barM : REST.cutFor.tableM;
}

/** How long a table runs across its facing, for the layouts that line seats along it. */
export const TABLE_LENGTH: Readonly<Record<TableKind, number>> = {
  'diner-laminate': 1.2,
  'noodle-ledge': 2.4,
  'checked-cloth-square': 0.8,
  'mismatched-tables': 0.8,
  'white-cloth-round': 1.0,
  'standing-ledge': 2.4,
  'marble-round': 0.72,
  'pod-table': 0.8,
  'communal-table': 2.6,
  'pedestal-mini': 0.6,
  'fruit-ledge': 2.4,
  'parlour-marble': 0.64,
};

/**
 * How much larger than life a table's tableware is built, so food and drink
 * read from the doorway; held down where the top is small or the settings sit
 * near its edge.
 */
export const TABLEWARE_SCALE: Readonly<Record<TableKind, number>> = {
  'diner-laminate': 1.35,
  'noodle-ledge': 1.3,
  'checked-cloth-square': 1.25,
  'mismatched-tables': 1.35,
  'white-cloth-round': 1.3,
  'standing-ledge': 1.35,
  'marble-round': 1.4,
  'pod-table': 1.35,
  'communal-table': 1.35,
  'pedestal-mini': 1.4,
  'fruit-ledge': 1.35,
  'parlour-marble': 1.4,
};

/** Yellow laminate with a ribbed chrome edge, on one chrome pedestal. */
const dinerLaminate: Piece = (p, c) => {
  p.soft('goods', 0, 0.752, 0, 1.2, 0.035, 0.7, 0.015, c.top);
  p.box('steel', 0, 0.735, 0, 1.22, 0.035, 0.72);
  p.cyl('steel', 0, 0, 0, 0.26, 0.03, undefined, 0.22, 16);
  p.cyl('steel', 0, 0.03, 0, 0.045, 0.7);
};

/** A ledge along the wall on timber brackets. */
const noodleLedge: Piece = (p, c) => {
  p.box('goods', 0, 1.02, 0, 2.4, 0.045, 0.36, c.top);
  for (const x of [-1.0, 0, 1.0]) p.box('goods', x, 0.86, -0.12, 0.05, 0.3, 0.1, c.wood);
};

/** A square table under a checked cloth that hangs over each edge. */
const checkedCloth: Piece = (p, c) => {
  for (const x of [-0.33, 0.33])
    for (const z of [-0.33, 0.33]) p.box('goods', x, 0.36, z, 0.05, 0.72, 0.05, c.wood);
  p.box('goods', 0, 0.745, 0, 0.84, 0.02, 0.84, N.white);
  /* The checks: squares of the brand's plum, every other one. */
  const n = 6;
  const s = 0.84 / n;
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1)
      if ((i + j) % 2 === 0)
        p.box(
          'goods',
          -0.42 + s * (i + 0.5),
          0.756,
          -0.42 + s * (j + 0.5),
          s,
          0.004,
          s,
          c.seatTrim,
        );
  /* The drop over each edge. */
  p.box('goods', 0, 0.67, 0.43, 0.84, 0.16, 0.01, N.white);
  p.box('goods', 0, 0.67, -0.43, 0.84, 0.16, 0.01, N.white);
  p.box('goods', 0.43, 0.67, 0, 0.01, 0.16, 0.84, N.white);
  p.box('goods', -0.43, 0.67, 0, 0.01, 0.16, 0.84, N.white);
};

/** A round one or a square one in timber, picked by where it stands. */
const mismatchedTables: Piece = (p, c) => {
  const round = Math.abs(Math.round(p.u * 3 + p.d * 5)) % 2 === 0;
  if (round) {
    p.cyl('goods', 0, 0.72, 0, 0.4, 0.035, c.top, 0.4, 20);
    p.cyl('goods', 0, 0.06, 0, 0.05, 0.66, c.wood);
    for (const [x, z] of [
      [0.22, 0],
      [-0.22, 0],
      [0, 0.22],
      [0, -0.22],
    ] as const)
      p.box(
        'goods',
        x / 2,
        0.04,
        z / 2,
        x === 0 ? 0.05 : 0.44,
        0.05,
        z === 0 ? 0.05 : 0.44,
        c.wood,
      );
  } else {
    p.box('goods', 0, 0.73, 0, 0.8, 0.04, 0.8, c.wood);
    for (const x of [-0.34, 0.34])
      for (const z of [-0.34, 0.34]) p.box('goods', x, 0.355, z, 0.05, 0.71, 0.05, c.wood);
    p.box('goods', 0, 0.68, 0.34, 0.66, 0.06, 0.03, c.wood);
  }
};

/** A round table in a white cloth to the floor, the cloth flaring a little at the hem. */
const whiteCloth: Piece = (p, c) => {
  p.cyl('goods', 0, 0, 0, 0.56, 0.76, c.top, 0.5, 28);
  p.cyl('goods', 0, 0.76, 0, 0.5, 0.012, c.top, 0.5, 28);
};

/** A concrete ledge to stand at, on black steel legs, with bag hooks under it. */
const standingLedge: Piece = (p) => {
  p.box('concrete', 0, 1.08, 0, 2.4, 0.05, 0.42);
  for (const x of [-1.05, 1.05]) p.box('darkMetal', x, 0.54, 0, 0.04, 1.08, 0.34);
  for (const x of [-0.6, 0, 0.6]) p.box('darkMetal', x, 0.98, 0.2, 0.02, 0.1, 0.02);
};

/** A small white-marble round on a black cast-iron base. */
const marbleRound: Piece = (p) => {
  p.cyl('marble', 0, 0.72, 0, 0.36, 0.03, undefined, 0.36, 22);
  p.cyl('darkMetal', 0, 0, 0, 0.24, 0.04, undefined, 0.2, 14);
  p.cyl('darkMetal', 0, 0.04, 0, 0.03, 0.68);
  p.hoop('darkMetal', 0, 0.45, 0, 0.08, 0.01);
};

/** A dark rounded table on one stem, its edge in the brand's ochre. */
const podTable: Piece = (p, c) => {
  p.soft('goods', 0, 0.725, 0, 0.8, 0.035, 0.7, 0.016, c.top);
  p.box('goods', 0, 0.705, 0, 0.82, 0.015, 0.72, c.seat);
  p.cyl('darkMetal', 0, 0, 0, 0.07, 0.7);
};

/** A thick timber slab on two black trestles, for strangers to share. */
const communalTable: Piece = (p, c) => {
  p.soft('goods', 0, 0.74, 0, 2.6, 0.07, 0.85, 0.025, c.top);
  for (const x of [-1.05, 1.05]) {
    p.box('darkMetal', x, 0.36, 0, 0.06, 0.7, 0.7);
    p.box('darkMetal', x, 0.02, 0, 0.1, 0.04, 0.8);
  }
};

/** A little white round on a tulip foot. */
const pedestalMini: Piece = (p, c) => {
  p.cyl('goods', 0, 0.68, 0, 0.3, 0.025, c.top, 0.3, 20);
  p.cyl('goods', 0, 0, 0, 0.22, 0.06, c.top, 0.05, 16);
  p.cyl('goods', 0, 0.06, 0, 0.035, 0.62, c.top);
};

/** A long pale-wood top on two upturned fruit crates, low enough to sit at on a crate. */
const fruitLedge: Piece = (p, c) => {
  p.box('goods', 0, 0.72, 0, 2.4, 0.04, 0.62, c.top);
  for (const x of [-0.95, 0.95]) {
    p.box('goods', x, 0.35, 0, 0.42, 0.7, 0.5, c.wood);
    for (const z of [-0.255, 0.255]) p.box('goods', x, 0.35, z, 0.36, 0.6, 0.01, c.seatTrim);
  }
};

/** A little marble round on a twisted purple tripod. */
const parlourMarble: Piece = (p, c) => {
  p.cyl('marble', 0, 0.7, 0, 0.32, 0.03, undefined, 0.32, 20);
  p.hoop('goods', 0, 0.7, 0, 0.32, 0.012, c.wood);
  for (const [x, z] of [
    [0.15, 0],
    [-0.08, 0.13],
    [-0.08, -0.13],
  ] as const)
    p.cyl('goods', x, 0, z, 0.014, 0.7, c.wood, 0.014, 6);
  p.hoop('goods', 0, 0.3, 0, 0.12, 0.01, c.wood);
};

const TABLES: Readonly<Record<TableKind, Piece>> = {
  'diner-laminate': dinerLaminate,
  'noodle-ledge': noodleLedge,
  'checked-cloth-square': checkedCloth,
  'mismatched-tables': mismatchedTables,
  'white-cloth-round': whiteCloth,
  'standing-ledge': standingLedge,
  'marble-round': marbleRound,
  'pod-table': podTable,
  'communal-table': communalTable,
  'pedestal-mini': pedestalMini,
  'fruit-ledge': fruitLedge,
  'parlour-marble': parlourMarble,
};

/** One of a restaurant's tables, cut to size and set down at a spot in its room. */
export function setTable(
  f: Fitter,
  c: Cols,
  kind: TableKind,
  at: { readonly u: number; readonly d: number; readonly face: Facing },
): void {
  const cut = topCut(DRAWN_TOP[kind], tableTop(kind));
  TABLES[kind](new Place(cutFitter(f, cut), at.u, at.d, at.face), c);
}
