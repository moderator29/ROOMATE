/**
 * The boathouse: a cream boarded hall under a steep tiled roof, its gable
 * all glass towards the lake, a deck on piles over the water, a jetty for
 * the tubs, and the cafe inside it. Built in its own frame: the middle of
 * the lake front is the origin, +z looks out over the water, +x is to its
 * right as it looks.
 */

import { Color, CylinderGeometry, SphereGeometry } from 'three';
import { GREEN_CAFE, GREEN_COLOURS, GREEN_JETTY, GREEN_PLAN, GREEN_SEAT } from '@roomate/content';
import { wire } from '../districts/utility.ts';
import type { Kit } from './build.ts';
import { addCafe } from './cafe.ts';
import { DECK_TABLES } from './greenPlan.ts';
import { SIGN_UV } from './greenMaterials.ts';
import { glaze, rod, slab, wall, type At, type Hole } from './joinery.ts';

const B = GREEN_PLAN.boathouse;
const PANES = GREEN_CAFE.backWindows;
const TRIM = new Color(GREEN_COLOURS.trim);
const FRAME = new Color(GREEN_COLOURS.frame);
const WHITE = new Color('#ffffff');
const OAK = new Color('#8a6238');
const DARK = new Color('#3a342d');
const BRASS = new Color('#c99a4a');
const LAMP = new Color(GREEN_COLOURS.lamp);
const CREAM = new Color('#f4ead2');
const RED = new Color('#bf4a36');
const STONE = new Color('#cfc6b4');

/** A round cafe table with a cloth's edge, and two stools, cut for raccoons. */
export function cafeTable(kit: Kit, x: number, y: number, z: number, parasol: Color | null): void {
  const top = new CylinderGeometry(0.42, 0.42, 0.045, 20);
  top.translate(x, y + GREEN_SEAT.table, z);
  kit.detail.add(top, CREAM);
  rod(kit.detail, [x, y, z], [x, y + GREEN_SEAT.table, z], 0.04, DARK);
  kit.detail.add(new CylinderGeometry(0.2, 0.24, 0.04, 14).translate(x, y + 0.02, z), DARK);
  for (const side of [-1, 1] as const) {
    const sx = x + side * 0.74;
    kit.detail.add(
      new CylinderGeometry(0.21, 0.2, 0.06, 16).translate(sx, y + GREEN_SEAT.top - 0.03, z),
      OAK,
    );
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      rod(
        kit.detail,
        [sx + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2],
        [sx + Math.cos(a) * 0.13, y + GREEN_SEAT.top - 0.05, z + Math.sin(a) * 0.13],
        0.018,
        DARK,
        5,
      );
    }
    /* A cup and a saucer, and the biscuit. */
    const cx = x + side * 0.2;
    kit.detail.add(
      new CylinderGeometry(0.075, 0.06, 0.012, 14).translate(
        cx,
        y + GREEN_SEAT.table + 0.03,
        z + 0.06,
      ),
      WHITE,
    );
    kit.detail.add(
      new CylinderGeometry(0.042, 0.03, 0.06, 12).translate(
        cx,
        y + GREEN_SEAT.table + 0.065,
        z + 0.06,
      ),
      WHITE,
    );
    kit.detail.add(
      new CylinderGeometry(0.03, 0.03, 0.014, 10).translate(
        cx + 0.02,
        y + GREEN_SEAT.table + 0.043,
        z - 0.05,
      ),
      OAK,
    );
  }
  if (parasol === null) return;
  rod(kit.plain, [x, y, z], [x, y + 2.35, z], 0.028, FRAME);
  /* Eight gores in two colours, a scalloped edge hanging from each. */
  for (let k = 0; k < 8; k++) {
    const colour = k % 2 === 0 ? parasol : CREAM;
    const from = (k / 8) * Math.PI * 2;
    kit.plain.add(
      new CylinderGeometry(0.02, 1.12, 0.42, 1, 1, true, from, Math.PI / 4).translate(
        x,
        y + 2.16,
        z,
      ),
      colour,
    );
    kit.plain.add(
      new CylinderGeometry(1.12, 1.12, 0.14, 1, 1, true, from, Math.PI / 4).translate(
        x,
        y + 1.88,
        z,
      ),
      colour,
    );
  }
  kit.plain.add(new SphereGeometry(0.045, 8, 6).translate(x, y + 2.4, z), BRASS);
}

function roof(kit: Kit): void {
  const half = B.width / 2;
  const rise = half * Math.tan(B.pitch);
  const over = 0.62;
  const slope = (half + over) / Math.cos(B.pitch);
  const y = B.floor + B.eaves + rise;
  const long = B.depth + 1.5;
  for (const side of [-1, 1] as const) {
    /* The tiles in courses, each lapping the one below, so the roof has an edge to catch light. */
    const courses = 13;
    for (let i = 0; i < courses; i++) {
      const t = (i + 0.5) / courses;
      const along = t * slope;
      const g = new CylinderGeometry(0.1, 0.1, 1, 4, 1);
      g.dispose();
      const cx = side * along * Math.cos(B.pitch);
      const cy = y - along * Math.sin(B.pitch) + 0.1;
      const shadeOf = 0.9 + ((i * 37) % 11) / 60;
      kit.tiles.add(
        slab(
          long,
          0.07,
          slope / courses + 0.05,
          side * (B.pitch - 0.07),
          cx,
          cy,
          -B.depth / 2 + 0.1,
        ),
        WHITE.clone().multiplyScalar(shadeOf),
      );
    }
    /* Soffit boards, bargeboards front and back, and a gutter. */
    kit.planks.add(
      slab(
        long - 0.1,
        0.05,
        slope - 0.06,
        side * B.pitch,
        (side * slope * Math.cos(B.pitch)) / 2,
        y - (slope * Math.sin(B.pitch)) / 2 + 0.02,
        -B.depth / 2 + 0.1,
      ),
      CREAM,
    );
    for (const z of [0.88, -B.depth - 0.66]) {
      kit.plain.add(
        slab(
          0.07,
          0.28,
          slope + 0.05,
          side * B.pitch,
          (side * slope * Math.cos(B.pitch)) / 2,
          y - (slope * Math.sin(B.pitch)) / 2 + 0.02,
          z,
        ),
        TRIM,
      );
    }
    const gx = side * (half + over);
    const gy = y - slope * Math.sin(B.pitch) + 0.02;
    rod(kit.plain, [gx, gy, 0.86], [gx, gy, -B.depth - 0.64], 0.06, TRIM);
    rod(
      kit.plain,
      [side * (half + 0.08), B.floor, -B.depth + 0.3],
      [side * (half + 0.08), gy - 0.2, -B.depth + 0.3],
      0.045,
      TRIM,
    );
    /* Brackets under the eaves. */
    for (let z = -0.4; z > -B.depth; z -= 1.7) {
      rod(
        kit.plain,
        [side * (half + 0.03), B.floor + B.eaves - 0.55, z],
        [side * (half + over - 0.08), gy - 0.02, z],
        0.035,
        TRIM,
        6,
      );
    }
  }
  rod(
    kit.tiles,
    [0, y + 0.12, 0.9],
    [0, y + 0.12, -B.depth - 0.68],
    0.13,
    new Color('#d8d0c8'),
    10,
  );
  /* The lantern on the ridge: louvres, a small roof, and a duck for a weathervane. */
  const lz = -B.depth * 0.42;
  kit.boards.box([0, y + 0.42, lz], [1.15, 0.9, 1.15], WHITE);
  for (const s of [-1, 1] as const) {
    for (let k = 0; k < 4; k++) {
      kit.detail.box([0, y + 0.3 + k * 0.14, lz + s * 0.585], [0.76, 0.05, 0.04], TRIM, 0, s * 0.5);
      kit.detail.box([s * 0.585, y + 0.3 + k * 0.14, lz], [0.04, 0.05, 0.76], TRIM);
    }
  }
  kit.plain.box([0, y + 0.9, lz], [1.4, 0.08, 1.4], TRIM);
  const cap = new CylinderGeometry(0.03, 1, 0.75, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.translate(0, y + 1.31, lz);
  kit.tiles.add(cap);
  rod(kit.plain, [0, y + 1.6, lz], [0, y + 2.5, lz], 0.025, DARK);
  rod(kit.plain, [-0.42, y + 2.02, lz], [0.42, y + 2.02, lz], 0.016, BRASS, 6);
  const body = new SphereGeometry(0.2, 12, 8);
  body.scale(1.5, 0.75, 0.42);
  body.translate(0, y + 2.52, lz);
  kit.plain.add(body, BRASS);
  kit.plain.add(new SphereGeometry(0.1, 10, 8).translate(0.25, y + 2.74, lz), BRASS);
  kit.plain.box([0.4, y + 2.72, lz], [0.14, 0.035, 0.07], BRASS);
  kit.plain.box([-0.32, y + 2.6, lz], [0.16, 0.05, 0.06], BRASS, 0, 0);
  /* The chimney. */
  kit.stone.box([GREEN_CAFE.stove.at[0], y - 0.35, -B.depth + 1.6], [0.72, 2.1, 0.72], WHITE);
  kit.plain.box([GREEN_CAFE.stove.at[0], y + 0.74, -B.depth + 1.6], [0.9, 0.12, 0.9], STONE);
  for (const s of [-0.16, 0.16]) {
    kit.plain.add(
      new CylinderGeometry(0.1, 0.12, 0.34, 10).translate(
        GREEN_CAFE.stove.at[0] + s,
        y + 0.96,
        -B.depth + 1.6,
      ),
      new Color('#b9694c'),
    );
  }
}

function deck(kit: Kit, winter: boolean): void {
  const w = B.deck.width;
  const d = B.deck.depth;
  const y = B.floor;
  const rail = y + 0.62;
  /* Boards laid across, a joint between each. */
  for (let z = 0.09; z < d; z += 0.19) {
    kit.planks.box(
      [0, y - 0.03, z],
      [w, 0.06, 0.172],
      WHITE.clone().multiplyScalar(0.92 + ((z * 97) % 1) * 0.14),
    );
  }
  kit.planks.box([0, y - 0.16, d - 0.05], [w, 0.22, 0.1], CREAM);
  for (const s of [-1, 1] as const)
    kit.planks.box([s * (w / 2 - 0.05), y - 0.16, d / 2], [0.1, 0.22, d], CREAM);
  for (let x = -w / 2 + 0.2; x <= w / 2; x += (w - 0.4) / 5) {
    for (const z of [0.6, d - 0.25])
      rod(kit.plain, [x, GREEN_PLAN.water.bed, z], [x, y - 0.06, z], 0.11, OAK, 10);
  }
  /* Posts and two rails, open where the jetty leaves. */
  const jetty = GREEN_JETTY.x;
  for (let i = 0; i <= 7; i++) {
    const x = -w / 2 + 0.1 + ((w - 0.2) * i) / 7;
    if (Math.abs(x - jetty) < 0.8) continue;
    kit.plain.box([x, y + 0.33, d - 0.08], [0.09, 0.66, 0.09], FRAME);
    kit.plain.add(new SphereGeometry(0.065, 8, 6).translate(x, y + 0.71, d - 0.08), FRAME);
  }
  for (const [from, to] of [
    [-w / 2 + 0.1, jetty - 0.9],
    [jetty + 0.9, w / 2 - 0.1],
  ] as const) {
    if (to - from < 0.3) continue;
    for (const ry of [rail, y + 0.34])
      kit.plain.box([(from + to) / 2, ry, d - 0.08], [to - from, 0.05, 0.05], FRAME);
  }
  for (const s of [-1, 1] as const) {
    for (const z of [0.4, 1.8, 3.2])
      kit.plain.box([s * (w / 2 - 0.1), y + 0.33, z], [0.09, 0.66, 0.09], FRAME);
    for (const ry of [rail, y + 0.34])
      kit.plain.box([s * (w / 2 - 0.1), ry, d / 2], [0.05, 0.05, d - 0.3], FRAME);
  }
  /* The jetty, its board, and two posts to tie a tub to. */
  for (let z = d + 0.08; z < GREEN_JETTY.to; z += 0.19) {
    kit.planks.box(
      [jetty, y - 0.16, z],
      [GREEN_JETTY.width, 0.06, 0.172],
      WHITE.clone().multiplyScalar(0.9 + ((z * 61) % 1) * 0.16),
    );
  }
  for (let z = d + 0.4; z < GREEN_JETTY.to; z += 1.8) {
    for (const s of [-1, 1] as const) {
      rod(
        kit.plain,
        [jetty + s * 0.7, GREEN_PLAN.water.bed, z],
        [jetty + s * 0.7, y + 0.28, z],
        0.08,
        OAK,
        10,
      );
    }
  }
  const by = y + 1.55;
  for (const s of [-1, 1] as const) {
    rod(
      kit.plain,
      [jetty + s * 0.86, y, d - 0.08],
      [jetty + s * 0.86, by + 0.42, d - 0.08],
      0.05,
      FRAME,
    );
  }
  kit.plain.box([jetty, by + 0.1, d - 0.1], [1.72, 0.78, 0.05], RED);
  kit.signs.quad([jetty, by + 0.1, d - 0.07], 1.62, 0.7, 0, SIGN_UV.tubs);
  DECK_TABLES.forEach((t, i) => {
    cafeTable(kit, t.x, y, t.z, winter ? null : i % 2 === 0 ? RED : new Color('#e0a53a'));
  });
  if (winter) {
    /* The parasols are in the shed. In their place, a basket of coals between the tables. */
    for (const x of [-2.9, 3.1]) {
      kit.crisp.add(
        new CylinderGeometry(0.3, 0.2, 0.34, 10, 1, true).translate(x, y + 0.42, 1.5),
        DARK,
      );
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        rod(
          kit.crisp,
          [x + Math.sin(a) * 0.24, y, 1.5 + Math.cos(a) * 0.24],
          [x + Math.sin(a) * 0.17, y + 0.3, 1.5 + Math.cos(a) * 0.17],
          0.02,
          DARK,
          5,
        );
      }
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4;
        const r = 0.05 + (k % 3) * 0.075;
        kit.glow.box(
          [x + Math.sin(a) * r, y + 0.56 + (k % 2) * 0.05, 1.5 + Math.cos(a) * r],
          [0.11, 0.1, 0.11],
          new Color(k % 2 === 0 ? '#ff7a2e' : '#ffb04a'),
          a,
        );
      }
    }
  }
  /* Lamps on a string, eaves to posts and back. */
  for (const s of [-1, 1] as const) {
    rod(
      kit.plain,
      [s * (w / 2 - 0.1), y, d - 0.1],
      [s * (w / 2 - 0.1), y + 2.9, d - 0.1],
      0.045,
      FRAME,
    );
  }
  const lines: readonly (readonly [At, At])[] = [
    [
      [-B.width / 2, y + B.eaves, 0.2],
      [-w / 2 + 0.1, y + 2.9, d - 0.1],
    ],
    [
      [B.width / 2, y + B.eaves, 0.2],
      [w / 2 - 0.1, y + 2.9, d - 0.1],
    ],
    [
      [-w / 2 + 0.1, y + 2.9, d - 0.1],
      [w / 2 - 0.1, y + 2.9, d - 0.1],
    ],
  ];
  for (const [a, z] of lines) {
    const sag = 0.42;
    wire(kit.plain, a, z, sag, 0.012);
    const span = Math.hypot(z[0] - a[0], z[2] - a[2]);
    const count = Math.round(span / 0.8);
    for (let k = 1; k < count; k++) {
      const t = k / count;
      kit.glow.add(
        new SphereGeometry(0.065, 6, 4).translate(
          a[0] + (z[0] - a[0]) * t,
          a[1] + (z[1] - a[1]) * t - sag * 4 * t * (1 - t) - 0.07,
          a[2] + (z[2] - a[2]) * t,
        ),
        LAMP,
      );
    }
  }
}

export function addBoathouse(kit: Kit, winter = false): void {
  const w = B.width / 2;
  const rise = w * Math.tan(B.pitch);
  const top = B.eaves;
  const y = B.floor;
  /* A stone footing down past the bank and into the water. */
  kit.stone.box([0, y - 0.75, -B.depth / 2], [B.width + 0.16, 1.4, B.depth + 0.16], WHITE);
  const doors: Hole = { x: 0, y: 0.02, w: 2.5, h: 2.25 };
  const left: Hole = { x: -2.72, y: 0.62, w: 1.75, h: 1.62 };
  const right: Hole = { x: 2.72, y: 0.62, w: 1.75, h: 1.62 };
  const high: Hole = { x: 0, y: top + 0.05, w: 2.3, h: 0.7, arch: true };
  wall(
    kit,
    [
      [-w, 0],
      [w, 0],
      [w, top],
      [0, top + rise],
      [-w, top],
    ],
    [doors, left, right, high],
    [0, y, 0],
    0,
  );
  glaze(kit, left, 3, 3, [0, y, 0], 0);
  glaze(kit, right, 3, 3, [0, y, 0], 0);
  glaze(kit, high, 4, 1, [0, y, 0], 0);
  /* The doors stand open, folded back against the wall. */
  for (const s of [-1, 1] as const) {
    kit.plain.box([s * 1.28, y + 1.14, 0.03], [0.1, 2.26, 0.26], TRIM);
    kit.plain.box([s * 1.32, y + 1.1, 0.62], [0.06, 2.16, 0.1], TRIM);
    kit.plain.box([s * 1.32, y + 1.1, 0.09], [0.06, 2.16, 0.1], TRIM);
    for (const h of [0.16, 0.85, 2.1])
      kit.plain.box([s * 1.32, y + h, 0.36], [0.06, 0.12, 0.6], TRIM);
    kit.glass.quad([s * 1.32, y + 1.45, 0.36], 0.5, 1.2, Math.PI / 2);
  }
  kit.plain.box([0, y + 2.32, 0.05], [2.9, 0.16, 0.2], TRIM);
  /* The board, on two brackets over the doors, with its own lamps. */
  kit.plain.box([0, y + 2.82, 0.12], [4.5, 0.86, 0.09], TRIM);
  kit.signs.quad([0, y + 2.82, 0.17], 4.36, 0.76 * 1.43, 0, SIGN_UV.cafe);
  for (const s of [-1.3, 1.3]) {
    rod(kit.plain, [s, y + 3.3, 0.1], [s, y + 3.46, 0.5], 0.018, DARK, 6);
    kit.plain.add(
      new CylinderGeometry(0.03, 0.13, 0.13, 12, 1, true).translate(s, y + 3.42, 0.52),
      DARK,
    );
    kit.glow.add(new SphereGeometry(0.055, 8, 6).translate(s, y + 3.36, 0.52), LAMP);
  }
  /* Corner boards, and a plate where the gable begins. */
  for (const s of [-1, 1] as const) {
    for (const z of [0.02, -B.depth - 0.02])
      kit.plain.box([s * w, y + top / 2, z], [0.2, top, 0.2], FRAME);
  }
  /* The long sides: four tall windows each, a striped awning over the landward one. */
  const holes: Hole[] = [1.6, 4.2, 6.8, 9.4].map((x) => ({
    x: x - B.depth / 2,
    y: 0.62,
    w: 1.4,
    h: 1.75,
  }));
  for (const s of [-1, 1] as const) {
    const turn = (s * Math.PI) / 2;
    const at: At = [s * w, y, -B.depth / 2];
    wall(
      kit,
      [
        [-B.depth / 2, 0],
        [B.depth / 2, 0],
        [B.depth / 2, top],
        [-B.depth / 2, top],
      ],
      holes,
      at,
      turn,
    );
    for (const h of holes) {
      glaze(kit, h, 2, 3, at, turn);
      /* Shutters, and a window box with something alive in it. */
      const z = at[2] - h.x * Math.sin(turn);
      for (const side of [-1, 1] as const) {
        kit.plain.box([s * (w + 0.04), y + 1.5, z + side * 0.92], [0.05, 1.75, 0.36], TRIM);
        for (let k = 0; k < 6; k++)
          kit.detail.box(
            [s * (w + 0.075), y + 0.85 + k * 0.26, z + side * 0.92],
            [0.02, 0.05, 0.28],
            new Color('#4a7d6d'),
          );
      }
      kit.plain.box([s * (w + 0.2), y + 0.44, z], [0.26, 0.2, 1.36], OAK);
      /* Nothing grows in a window box in the snow. */
      for (let k = 0; k < (winter ? 0 : 7); k++) {
        const petal =
          [RED, new Color('#f2c14e'), new Color('#f6efe2'), new Color('#d9748c')][k % 4] ?? RED;
        kit.detail.add(
          new SphereGeometry(0.1, 6, 5).translate(
            s * (w + 0.2),
            y + 0.58 + (k % 2) * 0.05,
            z - 0.55 + k * 0.185,
          ),
          new Color('#58813f'),
        );
        kit.detail.add(
          new SphereGeometry(0.055, 6, 5).translate(
            s * (w + 0.24),
            y + 0.67 + (k % 3) * 0.03,
            z - 0.55 + k * 0.185,
          ),
          petal,
        );
      }
    }
  }
  /* The landward end is glass too, over the counter: seen from outside its left is the room's right. */
  const landward: Hole[] = [
    ...PANES.x.map((x) => ({ x: -x, y: PANES.sill, w: PANES.width, h: PANES.height })),
    { x: 0, y: top + 0.1, w: 1.9, h: 0.5, arch: true },
  ];
  wall(
    kit,
    [
      [-w, 0],
      [w, 0],
      [w, top],
      [0, top + rise],
      [-w, top],
    ],
    landward,
    [0, y, -B.depth],
    Math.PI,
  );
  for (const h of landward)
    glaze(kit, h, h.arch === true ? 3 : 2, h.arch === true ? 1 : 3, [0, y, -B.depth], Math.PI);
  roof(kit);
  deck(kit, winter);
  addCafe(kit, winter);
}
