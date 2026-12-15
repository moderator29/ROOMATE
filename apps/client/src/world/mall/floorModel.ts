/**
 * The code-built furniture on the mall's public floor: the round
 * information desk in the entrance hall, the food court's planter dividers
 * and tray station, and the concourse kiosks. Laid into the shell's builder,
 * so it costs no draw call of its own. The food court's tables and chairs
 * are real models (`MallDressing.tsx`) at content's positions
 * (`mall/floor.ts`), which the crowd reads too, so a diner always sits on a
 * chair.
 */

import {
  MALL_FOOD_COURT,
  MALL_INFO_DESK,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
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

/**
 * The food court's fixed parts: two low planter dividers along the aisle and
 * a tray-return station. The tables, chairs and ferns are real models
 * (`MallDressing.tsx`).
 */
function foodCourt(b: Builder): void {
  const f = MALL_FOOD_COURT;
  const y = mallLevelY(f.level);
  for (const side of [-1, 1]) {
    const z = side * 1.35;
    b.box('timber', 35, y + 0.25, z, 6.4, 0.5, 0.4);
    b.box('soil', 35, y + 0.505, z, 6.2, 0.02, 0.3);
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
