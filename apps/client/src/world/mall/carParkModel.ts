/**
 * Level P1 of the car park, the part the mall's lifts open onto: a
 * concrete deck under a low soffit of strip lights, columns on a 7.5 m
 * grid banded in yellow and black with the level on them, two rows of
 * painted bays either side of a one-way aisle with arrows, a pay machine
 * and a trolley bay by the lobby's glass doors.
 *
 * It stands in for Lane 10's car park (`content/building/` car-park kit)
 * until that is placed under Glasswharf; the lobby and the lifts are the
 * seam, and only this file changes when it lands.
 */

import { mallLevelY, MALL_STOREY } from '@roomate/content';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;

/** The car-park hall on plan, south of the lift lobby. */
export const CAR_PARK = { x0: -2, x1: 34, z0: -22, z1: -8.3 } as const;
/** Bay size and the rows' inner edges. */
const BAY = { width: 2.5, depth: 5 } as const;
/** Clear height under the strip lights. */
export const CAR_PARK_CLEAR = 2.6;

/** Where each bay's middle is, and which way a car in it faces (+1 north, -1 south). */
export function carParkBays(): readonly {
  readonly x: number;
  readonly z: number;
  readonly facing: 1 | -1;
}[] {
  const bays: { x: number; z: number; facing: 1 | -1 }[] = [];
  for (let x = CAR_PARK.x0 + 1.5 + BAY.width / 2; x < CAR_PARK.x1 - 3; x += BAY.width) {
    /* Every third bay is a column's: skip it. */
    if (Math.round((x - CAR_PARK.x0) / BAY.width) % 3 === 0) continue;
    bays.push({ x, z: CAR_PARK.z0 + BAY.depth / 2, facing: -1 });
    bays.push({ x, z: CAR_PARK.z1 - BAY.depth / 2, facing: 1 });
  }
  return bays;
}

export function buildCarPark(b: Builder): void {
  const y = mallLevelY('p1');
  const c = CAR_PARK;
  const soffit = y + CAR_PARK_CLEAR;
  b.span('deck', c.x0, y - 0.3, c.z0, c.x1, y, c.z1);
  b.span('concrete', c.x0, soffit, c.z0, c.x1, -MALL_STOREY.slab, c.z1);
  b.span('concrete', c.x0 - 0.3, y, c.z0, c.x0, soffit, c.z1);
  b.span('concrete', c.x0, y, c.z0 - 0.3, c.x1, soffit, c.z0);
  b.span('concrete', c.x1, y, c.z0, c.x1 + 0.3, soffit, c.z1);
  /* The north wall west of the lift lobby, which has its own. */
  b.span('concrete', c.x0, y, c.z1, 18, soffit, c.z1 + 0.3);
  /* A painted band along the walls at bumper height. */
  b.span('paintYellow', c.x0, y + 0.9, c.z0, c.x1, y + 1.05, c.z0 + 0.02);
  /* Bays: white lines, and a hatched walkway to the lobby doors. */
  for (const bay of carParkBays()) {
    const z0 = bay.facing === -1 ? c.z0 : c.z1 - BAY.depth;
    for (const dx of [-BAY.width / 2, BAY.width / 2]) {
      b.span('paint', bay.x + dx - 0.05, y, z0, bay.x + dx + 0.05, y + 0.004, z0 + BAY.depth);
    }
  }
  for (let x = 26.5; x < 32.5; x += 0.6) b.span('paint', x, y, c.z1 - 5, x + 0.3, y + 0.004, c.z1);
  /* The aisle: a centre line and arrows that say one way. */
  const aisleZ = (c.z0 + c.z1) / 2;
  for (let x = c.x0 + 2; x < c.x1 - 2; x += 3)
    b.span('paint', x, y, aisleZ - 0.06, x + 1.5, y + 0.004, aisleZ + 0.06);
  for (let x = c.x0 + 5; x < c.x1 - 4; x += 9) {
    b.span('paint', x, y, aisleZ + 0.9, x + 1.6, y + 0.004, aisleZ + 1.1);
    b.box('paint', x + 1.4, y + 0.002, aisleZ + 1.25, 0.8, 0.004, 0.12, { rotY: Math.PI / 4 });
    b.box('paint', x + 1.4, y + 0.002, aisleZ + 0.75, 0.8, 0.004, 0.12, { rotY: -Math.PI / 4 });
  }
  /* Columns on the bay grid, banded so a bumper sees them, with the level plate. */
  for (let x = c.x0 + 1.5; x < c.x1 - 2; x += BAY.width * 3) {
    for (const z of [c.z0 + BAY.depth, c.z1 - BAY.depth]) {
      b.span('concrete', x - 0.3, y, z - 0.3, x + 0.3, soffit, z + 0.3);
      for (let k = 0; k < 4; k += 1) {
        b.span(
          k % 2 === 0 ? 'paintYellow' : 'fascia',
          x - 0.31,
          y + k * 0.2,
          z - 0.31,
          x + 0.31,
          y + (k + 1) * 0.2,
          z + 0.31,
        );
      }
      b.span('goods', x - 0.31, y + 1.5, z - 0.31, x + 0.31, y + 1.9, z + 0.31, {
        colour: [0.12, 0.25, 0.55],
      });
    }
  }
  /* Strip lights over the aisle and over each row. */
  for (const z of [c.z0 + 2.5, aisleZ, c.z1 - 2.5]) {
    for (let x = c.x0 + 2; x < c.x1 - 2; x += 4)
      b.span('lightLine', x, soffit - 0.05, z - 0.06, x + 2.4, soffit, z + 0.06);
  }
  /* The pay machine and a trolley bay by the doors. */
  b.span('darkMetal', 24.6, y, c.z1 - 0.7, 25.6, y + 1.7, c.z1 - 0.2);
  b.span('goodsGlow', 24.75, y + 1.1, c.z1 - 0.71, 25.45, y + 1.5, c.z1 - 0.7, {
    colour: [0.55, 0.75, 0.9],
  });
  b.span('steel', 33, y, c.z1 - 4, 33.6, y + 1.0, c.z1 - 0.6);
}
