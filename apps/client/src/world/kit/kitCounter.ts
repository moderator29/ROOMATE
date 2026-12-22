/**
 * A serving counter on the pavement, built for the people who use it: the
 * keeper behind it stands 1.31 m and shows chest and arms over the top, and
 * a customer the same height reaches across. A panelled front on a dark
 * plinth, a timber top with an overhang, a till, a price card, and what the
 * shop sells laid out in front of you: fruit in baskets, folded knitwear,
 * buns under glass or books on a rack.
 */

import {
  type BufferGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
} from 'three';
import type { KitBatches } from './kitBuilding.ts';
import { DISPLAYS } from './kitTextures.ts';

/** Metres. The top is a raccoon's waist, not a person's. */
export const KIT_COUNTER = { top: 0.78, depth: 0.5, width: 2.6 } as const;

const TIMBER = new Color('#9a744e');
const PLINTH = new Color('#2f3030');
const TILL = new Color('#3a3d42');
const CARD = new Color('#f1ead9');
const WICKER = new Color('#b58a55');
const STEEL = new Color('#b9bec2');
const FRUIT = ['#e8902c', '#8fbf3f', '#d9412c', '#7d3b6a'].map((hex) => new Color(hex));
const GOODS = ['#d9482f', '#e8a02c', '#7fae3c', '#3f6f80', '#8c4f74', '#efe2c6'].map(
  (hex) => new Color(hex),
);

export interface KitCounterSpot {
  readonly x: number;
  readonly z: number;
  /** Radians about y: the way the keeper looks, out over the counter. */
  readonly facing: number;
  readonly width: number;
  /** The front's paint, from the shop's own board. */
  readonly paint: string;
  /** What it sells (`DISPLAYS`). */
  readonly display: number;
}

export function addKitCounter(batches: KitBatches, spot: KitCounterSpot): void {
  const cos = Math.cos(spot.facing);
  const sin = Math.sin(spot.facing);
  const at = (lx: number, y: number, lz: number): [number, number, number] => [
    spot.x + lx * cos + lz * sin,
    y,
    spot.z - lx * sin + lz * cos,
  ];
  const { top, depth } = KIT_COUNTER;
  const paint = new Color(spot.paint);
  const panel = paint.clone().multiplyScalar(1.16);
  const trim = batches.trim;
  trim.box(at(0, 0.05, 0), [spot.width - 0.06, 0.1, depth - 0.06], PLINTH, spot.facing);
  trim.box(at(0, (top + 0.06) / 2, 0), [spot.width, top - 0.14, depth], paint, spot.facing);
  trim.box(at(0, top - 0.025, 0.03), [spot.width + 0.1, 0.05, depth + 0.12], TIMBER, spot.facing);
  const panels = Math.max(2, Math.round(spot.width / 0.7));
  for (let k = 0; k < panels; k++) {
    const lx = -spot.width / 2 + (spot.width * (k + 0.5)) / panels;
    trim.box(
      at(lx, top / 2 - 0.02, depth / 2 + 0.008),
      [spot.width / panels - 0.12, top - 0.34, 0.016],
      panel,
      spot.facing,
    );
  }
  /** A turned shape standing on the counter. */
  const stand = (g: BufferGeometry, lx: number, y: number, lz: number, colour: Color): void => {
    g.rotateY(spot.facing);
    const [x, wy, z] = at(lx, y, lz);
    g.translate(x, wy, z);
    trim.add(g, colour);
  };
  const good = (k: number): Color => GOODS[k % GOODS.length] ?? CARD;
  /* A cloth runner over the front edge, scalloped along its foot. */
  const scallops = Math.max(6, Math.round(spot.width / 0.2));
  for (let k = 0; k < scallops; k++) {
    const lx = -spot.width / 2 + (spot.width * (k + 0.5)) / scallops;
    trim.box(
      at(lx, top - 0.1, depth / 2 + 0.098),
      [spot.width / scallops - 0.004, k % 2 === 0 ? 0.13 : 0.1, 0.012],
      k % 2 === 0 ? CARD : panel,
      spot.facing,
    );
  }
  /* The till at the keeper's right hand: a sloped screen on a drawer, and the day's price card. */
  const till = spot.width * 0.36;
  trim.box(at(till, top + 0.045, -0.04), [0.32, 0.09, 0.28], TILL, spot.facing);
  trim.box(at(till, top + 0.17, -0.06), [0.26, 0.17, 0.03], TILL, spot.facing, -0.4);
  trim.box(at(till, top + 0.172, -0.08), [0.22, 0.13, 0.012], STEEL, spot.facing, -0.4);
  trim.box(at(spot.width * 0.14, top + 0.09, 0.13), [0.2, 0.17, 0.012], CARD, spot.facing, -0.25);
  const from = -spot.width / 2 + 0.24;
  if (spot.display === DISPLAYS.clothes) {
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < 3 + (k % 2); j++)
        trim.box(
          at(from + k * 0.29, top + 0.026 + j * 0.05, 0.02),
          [0.24, 0.046, 0.3],
          good(k * 2 + (j % 2) * 3),
          spot.facing,
        );
  } else if (spot.display === DISPLAYS.cafe) {
    /* A glass cake stand, a tray of buns, a stack of cups. */
    stand(new CylinderGeometry(0.17, 0.17, 0.02, 16), from, top + 0.09, 0, CARD);
    stand(new CylinderGeometry(0.03, 0.07, 0.08, 10), from, top + 0.04, 0, CARD);
    stand(new CylinderGeometry(0.13, 0.13, 0.1, 16), from, top + 0.15, 0, good(4));
    stand(new CylinderGeometry(0.135, 0.13, 0.025, 16), from, top + 0.21, 0, CARD);
    trim.box(at(from + 0.45, top + 0.015, 0), [0.46, 0.03, 0.32], STEEL, spot.facing);
    for (let k = 0; k < 8; k++) {
      const bun = new SphereGeometry(0.062, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
      stand(bun, from + 0.29 + (k % 4) * 0.107, top + 0.03, k < 4 ? -0.07 : 0.07, WICKER);
    }
    for (let k = 0; k < 4; k++)
      stand(
        new CylinderGeometry(0.045, 0.034, 0.08, 9),
        from + 0.82,
        top + 0.04 + k * 0.03,
        0,
        CARD,
      );
  } else if (spot.display === DISPLAYS.books) {
    for (let k = 0; k < 14; k++)
      trim.box(
        at(from - 0.05 + k * 0.066, top + 0.11 + (k % 3) * 0.012, 0.02),
        [0.052, 0.22 + (k % 3) * 0.024, 0.18],
        good(k * 5 + 1),
        spot.facing,
      );
  } else {
    /* Round baskets heaped with fruit, tipped by their own weight. */
    for (let k = 0; k < 4; k++) {
      const lx = from + k * 0.31;
      stand(new CylinderGeometry(0.145, 0.11, 0.1, 12), lx, top + 0.05, 0.03, WICKER);
      stand(new CylinderGeometry(0.152, 0.152, 0.022, 12), lx, top + 0.1, 0.03, WICKER);
      for (let j = 0; j < 9; j++) {
        const ring = j === 8 ? 0 : j < 5 ? 0.09 : 0.045;
        const turn = j * 1.257 + k;
        stand(
          new IcosahedronGeometry(0.046, 1),
          lx + Math.cos(turn) * ring,
          top + (j === 8 ? 0.185 : j < 5 ? 0.115 : 0.155),
          0.03 + Math.sin(turn) * ring,
          FRUIT[k % FRUIT.length] ?? CARD,
        );
      }
    }
  }
}
