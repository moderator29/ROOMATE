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
  MALL_FOOD_HALL,
  MALL_INFO_DESK,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
  SHOPFRONT_Z,
  mallLevelY,
  foodHallBrands,
  foodHallClusters,
  foodHallMenuSpots,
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
    b.box('travertine', px, height / 2, pz, 0.62, height, 0.3, { rotY: turn });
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
  const h = MALL_FOOD_HALL;
  const trayX = h.wallX - 0.06 - h.trays.depth / 2;
  b.box('steel', trayX, y + 0.5, 0, h.trays.depth, 1.0, h.trays.width);
  b.box('darkMetal', trayX, y + 1.02, 0, h.trays.depth + 0.02, 0.04, h.trays.width + 0.02);
  b.box('goodsGlow', h.wallX - 0.07, y + 2.2, 0, 0.01, 0.4, 1.6, { colour: [0.98, 0.86, 0.6] });
  featureWall(b, y);
  foodCounters(b, y);
  /* Each pendant's cord, from the lamp's top to the ceiling. */
  const lampHeight = 0.95;
  for (const [k, c] of foodHallClusters().entries()) {
    h.pendantDrops.forEach((drop, i) => {
      const a = (i / h.pendantDrops.length) * Math.PI * 2 + k;
      const top = drop + lampHeight;
      const x = c.x + Math.sin(a) * h.pendantSpread;
      const z = c.z + Math.cos(a) * h.pendantSpread;
      b.box('darkMetal', x, y + (top + h.ceiling) / 2, z, 0.012, h.ceiling - top, 0.012);
    });
    b.cylinder('brass', c.x, y + h.ceiling - 0.04, c.z, 0.16, 0.04, 16);
  }
}

/**
 * The east wall: a dark marble plinth, slatted oak either side of the tray
 * return, and a dark marble band that carries the lit menu boxes
 * (`FoodHall.tsx` draws their faces).
 */
function featureWall(b: Builder, y: number): void {
  const h = MALL_FOOD_HALL;
  const f = MALL_FOOD_COURT;
  const x = h.wallX;
  const z0 = -SHOPFRONT_Z;
  const z1 = SHOPFRONT_Z;
  b.span('marbleDark', x - 0.12, y, z0, x, y + h.plinth, z1);
  for (const [a, c] of [
    [z0, -h.trayGap],
    [h.trayGap, z1],
  ] as const) {
    b.span('slatWall', x - 0.08, y + h.plinth, a, x, y + h.panelTop, c);
  }
  b.span('marbleDark', x - 0.1, y + h.panelTop, z0, x, y + h.ceiling - 0.25, z1);
  b.span('lightLine', x - 0.14, y + h.panelTop - 0.02, z0 + 0.2, x - 0.1, y + h.panelTop, z1 - 0.2);
  /* Behind the tray return, dark marble rather than the bare wall. */
  b.span('marbleDark', x - 0.06, y + h.plinth, -h.trayGap, x, y + h.panelTop, h.trayGap);
  /* The hall's side walls carry the same plinth, oak and marble band, so the room is one design. */
  for (const side of [-1, 1]) {
    const face = side * SHOPFRONT_Z;
    const inward = -side;
    const at = (depth: number): number => face + inward * depth;
    b.span(
      'marbleDark',
      f.hall.x0,
      y,
      Math.min(face, at(0.12)),
      x,
      y + h.plinth,
      Math.max(face, at(0.12)),
    );
    b.span(
      'slatWall',
      f.hall.x0,
      y + h.plinth,
      Math.min(face, at(0.08)),
      x - 0.12,
      y + h.panelTop,
      Math.max(face, at(0.08)),
    );
    b.span(
      'marbleDark',
      f.hall.x0,
      y + h.panelTop,
      Math.min(face, at(0.1)),
      x,
      y + h.ceiling - 0.25,
      Math.max(face, at(0.1)),
    );
  }
  /* The menu boxes' black steel cases; their lit faces are `FoodHall.tsx`'s. */
  const box = h.menuBoxes;
  for (const z of foodHallMenuSpots(box.count)) {
    b.box(
      'darkMetal',
      x - 0.1 - box.depth / 2,
      y + box.y,
      z,
      box.depth,
      box.height + 0.08,
      box.width + 0.08,
    );
  }
}

/**
 * A food counter under each menu box: a travertine front on a dark plinth, a
 * band in the brand's colour, a marble top, and a lit display of food behind
 * a glass guard, so the wall reads as a row of real counters, not a backdrop.
 */
function foodCounters(b: Builder, y: number): void {
  const h = MALL_FOOD_HALL;
  const c = h.counter;
  const brands = foodHallBrands();
  const back = h.wallX - 0.08;
  const x = back - c.depth / 2;
  const front = back - c.depth;
  for (const [i, z] of foodHallMenuSpots(h.menuBoxes.count).entries()) {
    const brand = brands[i];
    b.box('marbleDark', x + 0.03, y + 0.05, z, c.depth - 0.06, 0.1, c.width - 0.04);
    b.box('travertine', x, y + 0.1 + (c.height - 0.14) / 2, z, c.depth, c.height - 0.14, c.width);
    if (brand !== undefined) {
      const band = { colour: rgb(brand.palette.primary) };
      b.box('goods', front - 0.004, y + c.height - 0.2, z, 0.01, 0.08, c.width, band);
    }
    b.box('marble', x, y + c.height - 0.02, z, c.depth + 0.04, 0.04, c.width + 0.04);
    /* The display: a warm-lit tray of food, glass in front, a steel rail on top. */
    const shelf = y + c.height + 0.01;
    b.box('goodsGlow', x + 0.05, shelf, z, c.depth - 0.2, 0.02, c.width - 0.2, {
      colour: [0.98, 0.84, 0.58],
    });
    const trays = c.food.length;
    c.food.forEach((hex, k) => {
      const gz = z - c.width / 2 + 0.25 + (k * (c.width - 0.5)) / (trays - 1);
      const tray = (k + i) % trays === 0 ? 0.1 : 0.07;
      b.box('goods', x + 0.05, shelf + tray / 2 + 0.01, gz, 0.28, tray, 0.3, { colour: rgb(hex) });
    });
    b.box('glass', front + 0.1, shelf + c.glassHeight / 2, z, 0.01, c.glassHeight, c.width - 0.1);
    b.box('steel', x + 0.05, shelf + c.glassHeight, z, c.depth - 0.1, 0.02, c.width - 0.1);
  }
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
    b.box('marble', x, k.counter + 0.02, hatch - faces * 0.2, k.width + 0.1, 0.04, 0.5);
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
