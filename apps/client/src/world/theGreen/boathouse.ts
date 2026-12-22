/**
 * The boathouse: a cream boarded hall under a steep tiled roof, its gable
 * all glass towards the lake, a deck on piles over the water, a jetty for
 * the tubs, and the cafe inside it. Built in its own frame: the middle of
 * the lake front is the origin, +z looks out over the water, +x is to its
 * right as it looks.
 */

import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { GREEN_COLOURS, GREEN_JETTY, GREEN_PLAN, GREEN_SEAT } from '@roomate/content';
import { wire } from '../districts/utility.ts';
import type { Kit } from './build.ts';
import { DECK_TABLES } from './greenPlan.ts';
import { SIGN_UV } from './greenMaterials.ts';

const B = GREEN_PLAN.boathouse;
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

type At = readonly [number, number, number];

/** A round post or rail between two points. */
export function rod(
  b: Kit['plain'],
  from: At,
  to: At,
  radius: number,
  colour: Color,
  sides = 8,
): void {
  const a = new Vector3(...from);
  const z = new Vector3(...to);
  const dir = z.clone().sub(a);
  const g = new CylinderGeometry(radius, radius, dir.length(), sides, 1);
  g.rotateX(Math.PI / 2);
  g.lookAt(dir);
  g.translate((a.x + z.x) / 2, (a.y + z.y) / 2, (a.z + z.z) / 2);
  b.add(g, colour);
}

interface Hole {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** An arched head rather than a square one. */
  readonly arch?: boolean;
}

function holePath(h: Hole): Path {
  const p = new Path();
  p.moveTo(h.x - h.w / 2, h.y);
  p.lineTo(h.x + h.w / 2, h.y);
  p.lineTo(h.x + h.w / 2, h.y + h.h);
  if (h.arch === true) p.absarc(h.x, h.y + h.h, h.w / 2, 0, Math.PI, false);
  p.lineTo(h.x - h.w / 2, h.y + h.h);
  p.lineTo(h.x - h.w / 2, h.y);
  return p;
}

const THICK = 0.18;

/** A boarded wall with real openings, standing on the floor and facing +z before it is turned. */
function wall(
  kit: Kit,
  outline: readonly (readonly [number, number])[],
  holes: readonly Hole[],
  at: At,
  turn: number,
): void {
  const shape = new Shape();
  outline.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  shape.holes = holes.map(holePath);
  const g = new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -THICK);
  g.rotateY(turn);
  g.translate(...at);
  kit.boards.add(g, WHITE);
}

/** The frame, bars, sill and glass that fill a hole in a wall. */
function glaze(
  kit: Kit,
  h: Hole,
  across: number,
  up: number,
  at: At,
  turn: number,
  sill = true,
): void {
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const put = (b: Kit['plain'], x: number, y: number, z: number, size: At, colour: Color): void => {
    b.box([at[0] + x * cos + z * sin, at[1] + y, at[2] - x * sin + z * cos], size, colour, turn);
  };
  const t = 0.09;
  for (const side of [-1, 1] as const) {
    put(kit.plain, h.x + side * (h.w / 2 - t / 2), h.y + h.h / 2, 0.02, [t, h.h, 0.12], TRIM);
  }
  put(kit.plain, h.x, h.y + h.h - t / 2, 0.02, [h.w, t, 0.12], TRIM);
  put(kit.plain, h.x, h.y + t / 2, 0.02, [h.w, t, 0.12], TRIM);
  for (let i = 1; i < across; i++) {
    put(
      kit.plain,
      h.x - h.w / 2 + (h.w * i) / across,
      h.y + h.h / 2,
      -0.05,
      [0.045, h.h, 0.05],
      FRAME,
    );
  }
  for (let i = 1; i < up; i++) {
    put(kit.plain, h.x, h.y + (h.h * i) / up, -0.05, [h.w, 0.045, 0.05], FRAME);
  }
  if (sill) put(kit.plain, h.x, h.y - 0.05, 0.08, [h.w + 0.24, 0.08, 0.26], FRAME);
  kit.glass.quad(
    [at[0] + h.x * cos - 0.06 * sin, at[1] + h.y + h.h / 2, at[2] - h.x * sin - 0.06 * cos],
    h.w,
    h.h,
    turn,
  );
  if (h.arch === true) {
    const rim = new TorusGeometry(h.w / 2 - 0.02, 0.06, 6, 20, Math.PI);
    rim.translate(h.x, h.y + h.h, 0.02);
    rim.rotateY(turn);
    rim.translate(...at);
    kit.plain.add(rim, TRIM);
    const pane = new CylinderGeometry(h.w / 2, h.w / 2, 0.01, 20, 1, false, -Math.PI / 2, Math.PI);
    pane.rotateX(-Math.PI / 2);
    pane.rotateZ(Math.PI);
    pane.scale(1, -1, 1);
    pane.translate(h.x, h.y + h.h, -0.06);
    pane.rotateY(turn);
    pane.translate(...at);
    kit.glass.add(pane);
  }
}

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
      new CylinderGeometry(0.075, 0.06, 0.012, 14).translate(cx, y + 0.59, z + 0.06),
      WHITE,
    );
    kit.detail.add(
      new CylinderGeometry(0.042, 0.03, 0.06, 12).translate(cx, y + 0.625, z + 0.06),
      WHITE,
    );
    kit.detail.add(
      new CylinderGeometry(0.03, 0.03, 0.014, 10).translate(cx + 0.02, y + 0.603, z - 0.05),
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
  kit.stone.box([half * 0.56, y - 0.35, -B.depth + 1.6], [0.72, 2.1, 0.72], WHITE);
  kit.plain.box([half * 0.56, y + 0.74, -B.depth + 1.6], [0.9, 0.12, 0.9], STONE);
  for (const s of [-0.16, 0.16]) {
    kit.plain.add(
      new CylinderGeometry(0.1, 0.12, 0.34, 10).translate(
        half * 0.56 + s,
        y + 0.96,
        -B.depth + 1.6,
      ),
      new Color('#b9694c'),
    );
  }
}

/** A slab lying along z, tipped about z by `tilt`, its middle at a point. */
function slab(
  long: number,
  thick: number,
  wide: number,
  tilt: number,
  x: number,
  y: number,
  z: number,
): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(-wide / 2, -thick / 2);
  s.lineTo(wide / 2, -thick / 2);
  s.lineTo(wide / 2, thick / 2);
  s.lineTo(-wide / 2, thick / 2);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: long, bevelEnabled: false });
  g.translate(0, 0, -long / 2);
  g.rotateZ(-tilt);
  g.translate(x, y, z);
  return g;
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

/** What is seen through the glass: a counter and its shelves, tables, lamps, a stove. */
function inside(kit: Kit): void {
  const y = B.floor;
  const w = B.width / 2 - THICK;
  kit.hallPlanks.box([0, y - 0.05, -B.depth / 2], [B.width - 0.1, 0.1, B.depth - 0.1], WHITE);
  /* Panelled inner faces, so the room is a room and not the back of its boards. */
  const lining = new Color('#dfd2b4');
  for (const s of [-1, 1] as const) {
    kit.hall.box([s * (w - 0.02), y + 0.45, -B.depth / 2], [0.05, 0.9, B.depth - 0.4], TRIM);
  }
  kit.hall.box([0, y + 1.65, -B.depth + THICK + 0.03], [w * 2, 3.3, 0.05], lining);
  /* The counter across the back: top 0.80, a front in panels, a glass case of biscuits. */
  const cz = -B.depth + 2.6;
  kit.hall.box([0.6, y + 0.38, cz], [4.6, 0.76, 0.6], TRIM);
  for (let k = 0; k < 6; k++)
    kit.hall.box([-1.3 + k * 0.76, y + 0.4, cz + 0.31], [0.6, 0.52, 0.03], new Color('#3d7263'));
  kit.hallPlanks.box([0.6, y + 0.79, cz], [4.8, 0.06, 0.74], OAK);
  kit.hall.box([-0.7, y + 0.95, cz], [1.2, 0.26, 0.42], CREAM);
  kit.glass.box([-0.7, y + 1.1, cz], [1.3, 0.6, 0.5]);
  for (let k = 0; k < 10; k++) {
    kit.hall.add(
      new CylinderGeometry(0.05, 0.05, 0.03, 10).translate(
        -1.15 + (k % 5) * 0.22,
        y + 1.1,
        cz + (k > 4 ? 0.1 : -0.08),
      ),
      k % 3 === 0 ? BRASS : OAK,
    );
  }
  kit.hall.box([1.7, y + 1.04, cz], [0.7, 0.44, 0.44], new Color('#c9c4bb'));
  kit.hall.box([1.7, y + 1.29, cz], [0.76, 0.05, 0.48], RED);
  /* Shelves of cups and jars behind it. */
  for (let row = 0; row < 3; row++) {
    kit.hallPlanks.box([0.6, y + 1.3 + row * 0.42, -B.depth + 0.42], [4.4, 0.04, 0.3], OAK);
    for (let k = 0; k < 13; k++) {
      const tall = 0.11 + ((k * 5 + row * 3) % 4) * 0.035;
      kit.hall.add(
        new CylinderGeometry(0.06, 0.055, tall, 10).translate(
          -1.4 + k * 0.33,
          y + 1.32 + row * 0.42 + tall / 2,
          -B.depth + 0.42,
        ),
        [WHITE, RED, new Color('#7ba79a'), BRASS][(k + row) % 4] ?? WHITE,
      );
    }
  }
  kit.signs.quad([-2.7, y + 1.75, -B.depth + THICK + 0.1], 1, 1, 0, SIGN_UV.menu);
  /* Four tables down the hall, a pendant over each: the glow that makes the windows warm. */
  for (const [x, z] of [
    [-2.5, -2],
    [2.5, -2],
    [-2.5, -4.9],
    [2.5, -4.9],
  ] as const) {
    cafeTable({ ...kit, detail: kit.hall }, x, y, z, null);
    rod(kit.hall, [x, y + 2.2, z], [x, y + 4.4, z], 0.01, DARK, 5);
    kit.hall.add(new CylinderGeometry(0.06, 0.26, 0.2, 16, 1, true).translate(x, y + 2.16, z), RED);
    kit.glow.add(new SphereGeometry(0.085, 10, 8).translate(x, y + 2.07, z), LAMP);
  }
  /* Tie beams, and a retired tub hung from them. */
  for (const z of [-1.6, -4.4, -7.2]) {
    kit.hallPlanks.box([0, y + B.eaves - 0.12, z], [w * 2, 0.2, 0.18], OAK);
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
  wall(
    kit,
    [
      [-w, 0],
      [w, 0],
      [w, top],
      [0, top + rise],
      [-w, top],
    ],
    [],
    [0, y, -B.depth],
    Math.PI,
  );
  roof(kit);
  deck(kit, winter);
  inside(kit);
}
