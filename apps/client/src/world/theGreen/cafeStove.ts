/**
 * The stove end of The Damp Biscuit: the fire, the kettle on it, the
 * biscuits pegged out above it to dry, and in winter the boots and coats of
 * everyone who came in off the ice.
 */

import {
  CircleGeometry,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type Color,
} from 'three';
import { GREEN_CAFE, GREEN_SEAT } from '@roomate/content';
import { wire } from '../districts/utility.ts';
import type { Kit } from './build.ts';
import { BACK, CAFE_PAINT as P, contact, disc, turned, W, Y } from './cafeParts.ts';
import { rod, type At } from './joinery.ts';

const C = GREEN_CAFE;

function hearth(kit: Kit): void {
  const [sx, z] = C.stove.at;
  const x = sx + 0.15;
  const [w, d] = C.stove.hearth;
  kit.hall.box([x, Y + 0.03, z + 0.05], [w, 0.06, d], P.stone);
  for (let k = 0; k < 6; k++) {
    const tone = P.stone.clone().multiplyScalar(0.86 + (k % 3) * 0.07);
    kit.hall.box([x - w / 2 + 0.16 + k * 0.316, Y + 0.062, z + 0.05], [0.3, 0.008, d - 0.02], tone);
  }
  contact(kit, x, z + 0.05, w, d, 0.16);
  /* A brick back to it, so the boards do not burn. */
  kit.hall.box([x, Y + 0.76, BACK + 0.07], [w, 1.44, 0.06], P.mortar);
  for (let row = 0; row < 14; row++) {
    for (let k = 0; k < 6; k++) {
      const left = x - w / 2 + 0.17 + k * 0.29 + (row % 2) * 0.06;
      const tone = P.red.clone().multiplyScalar(0.62 + ((row * 5 + k * 3) % 7) * 0.05);
      kit.hall.box([left, Y + 0.11 + row * 0.102, BACK + 0.1], [0.275, 0.088, 0.07], tone);
    }
  }
}

function logs(kit: Kit, x: number, z: number): void {
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 4 - row; k++) {
      const lx = x + k * 0.17 + row * 0.085;
      const ly = Y + 0.15 + row * 0.145;
      const log = new CylinderGeometry(0.08, 0.08, 0.5, 9).rotateX(Math.PI / 2);
      kit.hall.add(log.translate(lx, ly, z), P.darkOak);
      kit.hall.add(new CircleGeometry(0.074, 9).translate(lx, ly, z + 0.252), P.pale);
    }
  }
}

/** Biscuits, pegged along a line to dry. They will not. */
function dryingLine(kit: Kit): void {
  const { from, to, height, pegged } = C.line;
  const a: At = [from[0], Y + height, from[1]];
  const b: At = [to[0], Y + height, to[1]];
  wire(kit.hall, a, b, 0.14, 0.008);
  for (let k = 0; k < pegged; k++) {
    const t = (k + 0.7) / (pegged + 0.4);
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    const y = a[1] - 0.14 * 4 * t * (1 - t);
    kit.hall.box([x, y - 0.01, z], [0.022, 0.075, 0.026], P.pale);
    if (k === 5) {
      /* And one sock, from the lake. */
      kit.hall.box([x, y - 0.13, z], [0.09, 0.2, 0.02], P.red);
      kit.hall.box([x + 0.045, y - 0.22, z], [0.17, 0.08, 0.022], P.cream);
      continue;
    }
    const swing = (((k * 37) % 7) / 7 - 0.5) * 0.6;
    const [outer, inner] = k % 3 === 1 ? [P.cocoa, P.cream] : [P.crust, P.gold];
    for (const [r, thick, colour] of [
      [0.088, 0.02, outer],
      [0.06, 0.026, inner],
    ] as const) {
      const round = new CylinderGeometry(r, r, thick, 20).rotateX(Math.PI / 2).rotateY(swing);
      kit.hall.add(round.translate(x, y - 0.115, z), colour);
    }
  }
}

export function addStove(kit: Kit): void {
  const [x, z] = C.stove.at;
  hearth(kit);
  turned(
    kit.hall,
    [
      [0.002, 0.24],
      [0.34, 0.24],
      [0.37, 0.28],
      [0.35, 0.36],
      [0.36, 0.62],
      [0.35, 0.8],
      [0.4, 0.85],
      [0.4, 0.9],
      [0.002, 0.92],
    ],
    [x, Y, z],
    P.iron,
    26,
  );
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    rod(
      kit.hall,
      [x + Math.cos(a) * 0.33, Y + 0.06, z + Math.sin(a) * 0.33],
      [x + Math.cos(a) * 0.25, Y + 0.28, z + Math.sin(a) * 0.25],
      0.03,
      P.iron,
    );
  }
  rod(kit.hall, [x, Y + 0.9, z], [x, Y + 4.6, z], 0.085, P.iron, 14);
  for (const y of [1, 2.1]) disc(kit.hall, 0.1, 0.04, [x, Y + y, z], P.iron);
  /* The fire behind its bars. */
  const face = z + 0.335;
  kit.glow.box([x - 0.05, Y + 0.55, face], [0.32, 0.26, 0.06], P.ember);
  kit.glow.box([x - 0.07, Y + 0.5, face + 0.032], [0.15, 0.08, 0.012], P.flame);
  for (let k = 0; k < 5; k++)
    kit.hall.box([x - 0.19 + k * 0.07, Y + 0.55, face + 0.045], [0.018, 0.28, 0.02], P.iron);
  for (const y of [0.4, 0.7])
    kit.hall.box([x - 0.05, Y + y, face + 0.04], [0.4, 0.04, 0.05], P.iron);
  /* The kettle, always just about to. */
  const top = Y + 0.92;
  turned(
    kit.hallMetal,
    [
      [0.13, 0],
      [0.15, 0.05],
      [0.13, 0.13],
      [0.05, 0.17],
      [0.02, 0.2],
      [0.002, 0.2],
    ],
    [x + 0.08, top, z + 0.06],
    P.copper,
    20,
  );
  rod(
    kit.hallMetal,
    [x - 0.04, top + 0.07, z + 0.06],
    [x - 0.16, top + 0.17, z + 0.06],
    0.02,
    P.copper,
  );
  const grip = new TorusGeometry(0.1, 0.01, 6, 14, Math.PI);
  kit.hallMetal.add(grip.translate(x + 0.08, top + 0.14, z + 0.06), P.brass);
  logs(kit, x + 0.72, z - 0.35);
  dryingLine(kit);
}

/** One boot, its toe the way `turn` looks. */
function boot(kit: Kit, x: number, z: number, turn: number, colour: Color): void {
  const y = Y + 0.066;
  const fx = Math.sin(turn);
  const fz = Math.cos(turn);
  turned(
    kit.hall,
    [
      [0.05, 0.02],
      [0.056, 0.1],
      [0.064, 0.25],
      [0.068, 0.27],
      [0.056, 0.27],
      [0.05, 0.12],
    ],
    [x, y, z],
    colour,
    12,
  );
  const toe = new SphereGeometry(0.062, 12, 8).scale(1, 0.75, 1.55).rotateY(turn);
  kit.hall.add(toe.translate(x + fx * 0.06, y + 0.045, z + fz * 0.06), colour);
  kit.hall.box([x + fx * 0.045, y + 0.008, z + fz * 0.045], [0.12, 0.022, 0.23], P.iron, turn);
}

export function addWetThings(kit: Kit, winter: boolean): void {
  const [bx, bz] = C.bench.at;
  const long = C.bench.long;
  const seat = Y + GREEN_SEAT.top;
  kit.hallPlanks.box([bx, seat - 0.08, bz], [0.4, 0.06, long], P.oak);
  kit.hall.box([bx, seat - 0.025, bz], [0.36, 0.05, long - 0.06], P.sage);
  for (const s of [-1, 1] as const)
    kit.hallPlanks.box([bx, Y + 0.1, bz + s * (long / 2 - 0.08)], [0.36, 0.2, 0.06], P.oak);
  contact(kit, bx, bz, 0.4, long, 0.18);
  /* Pegs, for whatever is dripping. */
  kit.hallPlanks.box([W - 0.08, Y + 1.5, -5.55], [0.04, 0.12, 0.95], P.oak);
  [P.red, P.mustard, P.blue].forEach((colour, k) => {
    const z = -5.9 + k * 0.33;
    rod(kit.hallMetal, [W - 0.08, Y + 1.5, z], [W - 0.17, Y + 1.53, z], 0.01, P.brass, 6);
    if (!winter) return;
    /* Shoulders, a skirt that falls, two sleeves with nobody in them, and a collar. */
    const coat = new LatheGeometry(
      [
        new Vector2(0.15, 0),
        new Vector2(0.115, 0.26),
        new Vector2(0.125, 0.46),
        new Vector2(0.1, 0.55),
        new Vector2(0.035, 0.6),
      ],
      12,
    ).scale(0.55, 1, 1);
    kit.hall.add(coat.translate(W - 0.17, Y + 0.9, z), colour);
    const sleeve = colour.clone().multiplyScalar(0.86);
    for (const s of [-1, 1] as const)
      rod(
        kit.hall,
        [W - 0.18, Y + 1.41, z + s * 0.1],
        [W - 0.21, Y + 1.04, z + s * 0.155],
        0.036,
        sleeve,
      );
    disc(kit.hall, 0.05, 0.05, [W - 0.17, Y + 1.5, z], P.cream);
  });
  if (!winter) return;
  C.boots.forEach(([x, z], i) => {
    const colour = [P.mustard, P.panel, P.red][i % 3] ?? P.red;
    const turn = Math.PI + (i - 1) * 0.35;
    boot(kit, x - 0.075, z, turn + 0.1, colour);
    boot(kit, x + 0.085, z + 0.03, turn - 0.16, colour);
  });
}
