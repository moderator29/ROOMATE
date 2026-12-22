/**
 * A serving counter on the pavement, built for the people who use it: the
 * keeper behind it stands 1.31 m and shows chest and arms over the top, and
 * a customer the same height reaches across. A panelled front on a dark
 * plinth, a timber top with an overhang, a till, jars and a price card.
 */

import { Color } from 'three';
import type { KitBatches } from './kitBuilding.ts';

/** Metres. The top is a raccoon's waist, not a person's. */
export const KIT_COUNTER = { top: 0.78, depth: 0.5 } as const;

const TIMBER = new Color('#9a744e');
const PLINTH = new Color('#2f3030');
const TILL = new Color('#3a3d42');
const CARD = new Color('#f1ead9');
const JARS = [
  new Color('#d9482f'),
  new Color('#e8a02c'),
  new Color('#7fae3c'),
  new Color('#c9a2b0'),
];

export interface KitCounterSpot {
  readonly x: number;
  readonly z: number;
  /** Radians about y: the way the keeper looks, out over the counter. */
  readonly facing: number;
  readonly width: number;
  /** The front's paint, from the shop's own board. */
  readonly paint: string;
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
  /* On the top: a till at the keeper's right hand, jars, and the day's price card. */
  trim.box(at(spot.width * 0.32, top + 0.09, -0.04), [0.3, 0.18, 0.26], TILL, spot.facing);
  trim.box(at(spot.width * 0.32, top + 0.2, -0.1), [0.22, 0.05, 0.1], CARD, spot.facing);
  JARS.forEach((jar, k) => {
    trim.box(
      at(-spot.width * 0.36 + k * 0.17, top + 0.08, 0.02),
      [0.11, 0.16, 0.11],
      jar,
      spot.facing,
    );
    trim.box(
      at(-spot.width * 0.36 + k * 0.17, top + 0.17, 0.02),
      [0.12, 0.025, 0.12],
      TILL,
      spot.facing,
    );
  });
  trim.box(at(0, top + 0.1, 0.12), [0.26, 0.19, 0.015], CARD, spot.facing, -0.25);
}
