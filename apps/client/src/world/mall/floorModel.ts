/**
 * The furniture on the mall's public floor that people use: the round
 * information desk in the entrance hall, and the food court's seating sea of
 * tables and chairs in the Level 2 east hall, with planter dividers and a
 * tray station. Laid into the shell's builder, so it costs no draw call of
 * its own. Positions are content's (`mall/floor.ts`), which the crowd reads
 * too, so a diner always sits on a chair.
 */

import {
  MALL_FOOD_COURT,
  MALL_INFO_DESK,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
  foodCourtTables,
  mallLevelY,
  mallTenantById,
} from '@roomate/content';
import { rgb } from './fitKit.ts';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;

/** A C-shaped desk of stone with a brass top band, open at the back for whoever staffs it. */
function infoDesk(b: Builder): void {
  const { x, z, radius, height } = MALL_INFO_DESK;
  const pieces = 14;
  /* The gap faces east, away from the doors: the way staff step in. */
  for (let i = 0; i < pieces; i += 1) {
    const a = -Math.PI * 0.85 + (i / (pieces - 1)) * Math.PI * 1.7;
    const px = x - Math.cos(a) * radius;
    const pz = z + Math.sin(a) * radius;
    const turn = Math.atan2(Math.cos(a), Math.sin(a));
    b.box('stone', px, height / 2, pz, 0.62, height, 0.3, { rotY: turn });
    b.box('brass', px, height + 0.02, pz, 0.64, 0.04, 0.42, { rotY: turn });
    b.box('lightLine', px - Math.cos(a) * 0.16, 0.08, pz + Math.sin(a) * 0.16, 0.6, 0.03, 0.01, {
      rotY: turn,
    });
  }
  /* A screen on the desk and the lit "i" totem behind it. */
  b.box('darkMetal', x - 0.5, height + 0.2, z, 0.04, 0.32, 0.5);
  b.box('goodsGlow', x - 0.52, height + 0.2, z, 0.01, 0.26, 0.44, { colour: [0.72, 0.84, 0.98] });
  b.box('darkMetal', x + 0.9, 1.3, z, 0.24, 2.6, 0.6);
  b.box('goodsGlow', x + 0.77, 2.1, z, 0.01, 0.5, 0.5, { colour: [0.98, 0.78, 0.32] });
}

/** One four-seat table: a stone top on a column, four chairs round it. */
function table(b: Builder, x: number, y: number, z: number, tone: number): void {
  const f = MALL_FOOD_COURT;
  const top = f.tableSize;
  b.box('stone', x, y + f.tableTop - 0.02, z, top, 0.04, top);
  b.box('darkMetal', x, y + f.tableTop / 2, z, 0.08, f.tableTop - 0.04, 0.08);
  b.box('darkMetal', x, y + 0.015, z, 0.5, 0.03, 0.5);
  const seat: readonly [number, number, number] =
    tone % 3 === 0 ? [0.78, 0.52, 0.3] : tone % 3 === 1 ? [0.35, 0.5, 0.42] : [0.86, 0.8, 0.7];
  const chairs: readonly (readonly [number, number])[] = [
    [f.chairOffset, 0],
    [-f.chairOffset, 0],
    [0, f.chairOffset],
    [0, -f.chairOffset],
  ];
  for (const [dx, dz] of chairs) {
    const cx = x + dx;
    const cz = z + dz;
    const turn = Math.atan2(dx, dz);
    b.box('goods', cx, y + f.seatY - 0.03, cz, 0.42, 0.05, 0.42, { rotY: turn, colour: seat });
    b.box(
      'goods',
      cx + Math.sin(turn) * 0.19,
      y + f.seatY + 0.22,
      cz + Math.cos(turn) * 0.19,
      0.4,
      0.42,
      0.04,
      {
        rotY: turn,
        colour: seat,
      },
    );
    for (const [lx, lz] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ] as const) {
      b.box('darkMetal', cx + lx, y + (f.seatY - 0.05) / 2, cz + lz, 0.025, f.seatY - 0.05, 0.025);
    }
  }
}

/** The seating sea, two low planter dividers along the aisle, and a tray-return station. */
function foodCourt(b: Builder): void {
  const f = MALL_FOOD_COURT;
  const y = mallLevelY(f.level);
  foodCourtTables().forEach((t, i) => table(b, t.x, y, t.z, i));
  for (const side of [-1, 1]) {
    const z = side * 1.35;
    b.box('timber', 35, y + 0.25, z, 6.4, 0.5, 0.4);
    b.box('soil', 35, y + 0.505, z, 6.2, 0.02, 0.3);
    for (let i = 0; i < 9; i += 1) b.blob('leaf', 32.2 + i * 0.7, y + 0.66, z, 0.22, 0.8, i);
  }
  /* Tray return against the east wall, with its lit sign. */
  b.box('steel', f.hall.x1 + 0.35, y + 0.5, 0, 0.6, 1.0, 2.4);
  b.box('darkMetal', f.hall.x1 + 0.35, y + 1.02, 0, 0.62, 0.04, 2.42);
  b.box('goodsGlow', f.hall.x1 + 0.6, y + 2.2, 0, 0.01, 0.4, 1.6, { colour: [0.98, 0.86, 0.6] });
}

/**
 * A concourse kiosk: a counter in the brand's colour on three sides, a lit
 * display along the hatch, four slim posts, a canopy, and the sign box on
 * top (its faces are the sign atlas's, drawn by `ShopFronts.tsx`).
 */
function kiosks(b: Builder): void {
  const k = MALL_KIOSK_SIZE;
  for (const kiosk of MALL_KIOSKS) {
    const brand = mallTenantById(kiosk.brandId);
    if (brand === undefined) continue;
    const { x, z, faces } = kiosk;
    const body = rgb(brand.palette.primary);
    const trim = rgb(brand.palette.secondary);
    const hatch = z + (faces * k.depth) / 2;
    b.box('goods', x, k.counter / 2, hatch - faces * 0.2, k.width, k.counter, 0.4, {
      colour: body,
    });
    for (const side of [-1, 1])
      b.box(
        'goods',
        x + side * (k.width / 2 - 0.2),
        k.counter / 2,
        z - faces * 0.2,
        0.4,
        k.counter,
        k.depth - 0.4,
        { colour: body },
      );
    b.box('stone', x, k.counter + 0.02, hatch - faces * 0.2, k.width + 0.1, 0.04, 0.5);
    b.box('glass', x, k.counter + 0.2, hatch - faces * 0.1, k.width - 0.3, 0.32, 0.3);
    b.box('goodsGlow', x, k.counter + 0.08, hatch - faces * 0.1, k.width - 0.4, 0.04, 0.24, {
      colour: rgb(brand.palette.accent),
    });
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        b.box(
          'darkMetal',
          x + sx * (k.width / 2 - 0.05),
          k.canopy / 2,
          z + sz * (k.depth / 2 - 0.05),
          0.05,
          k.canopy,
          0.05,
        );
    b.box('goods', x, k.canopy + 0.05, z, k.width + 0.5, 0.1, k.depth + 0.5, { colour: trim });
    b.box('lightLine', x, k.canopy - 0.01, z, k.width + 0.3, 0.01, k.depth + 0.3);
    b.box('darkMetal', x, k.canopy + 0.38, z, k.width - 0.1, 0.56, 0.3);
  }
}

export function buildMallFloor(b: Builder): void {
  infoDesk(b);
  foodCourt(b);
  kiosks(b);
}
