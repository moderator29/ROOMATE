/**
 * The snow lying on the plaza, as one mesh in the Row's own snow: a soft
 * sheet that hides the slabs and their joints, what the shovels threw beside
 * the swept ways and the water, the wind's drifts against planters, kiosk
 * and lamps, and the plough's bank along the kerbs. Pure, so where it lies
 * is tested without a renderer. The swept ways and the water are laid over
 * the sheet (`plazaFloor.ts`), which is why it stays under two and a half
 * centimetres wherever it is not a heap.
 */

import type { BufferGeometry } from 'three';
import { Color } from 'three';
import {
  GLASSWHARF_PLAZA,
  KERB_SNOW,
  PLAZA_FLOOR,
  PLAZA_KIOSK,
  PLAZA_SNOW,
  PLAZA_WATER,
  WATER_GRID,
  type PlazaWay,
} from '@roomate/content';
import { run, skinGeometry, type Rib, type Skin } from '../winter/snowRelief.ts';
import { snowNoise } from '../winter/snowNoise.ts';

const P = PLAZA_SNOW;
type Spot = readonly [number, number];

/** Metres from a point to the edge of a swept way: less than nothing on it. */
export function offWay([x, z]: Spot, { from, to, width }: PlazaWay): number {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const t = Math.min(
    1,
    Math.max(0, ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz)),
  );
  return Math.hypot(x - from[0] - dx * t, z - from[1] - dz * t) - width / 2;
}

/** And to the edge of the water's stone. */
export function offWater([x, z]: Spot): number {
  const dx = Math.abs(x - WATER_GRID.x) - PLAZA_WATER.halfX - PLAZA_WATER.edge;
  const dz = Math.abs(z - WATER_GRID.z) - PLAZA_WATER.halfZ - PLAZA_WATER.edge;
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
}

/** How much of a heap may stand here, 0 to 1: none on a way, none in the water, coming up over half a metre. */
export function roomFor(at: Spot, but?: PlazaWay): number {
  const clear = Math.min(
    offWater(at),
    ...PLAZA_FLOOR.ways.filter((way) => way !== but).map((way) => offWay(at, way)),
  );
  const t = Math.min(1, Math.max(0, (clear - 0.05) / 0.5));
  return t * t * (3 - 2 * t);
}

const lumps = (a: number, salt: number): number =>
  0.45 + 0.75 * snowNoise(a / 1.7, salt, 2.2, 97) + 0.3 * (snowNoise(a / 0.5, salt, 7.1, 41) - 0.5);

/** The sheet itself, over one field. */
function sheet(into: Skin, field: (typeof PLAZA_FLOOR.fields)[number]): void {
  const clean = new Color(KERB_SNOW.colour);
  const hollow = new Color(KERB_SNOW.hollow);
  const tone = new Color();
  const [west, east] = field.x;
  const [north, south] = field.z;
  const columns = Math.ceil((east - west) / P.cellM);
  const rows = Math.ceil((south - north) / P.cellM);
  const base = into.position.length / 3;
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= columns; c += 1) {
      const x = west + ((east - west) * c) / columns;
      const z = north + ((south - north) * r) / rows;
      const roll = snowNoise(x / P.rollM, z / P.rollM, 3.3, 61);
      into.position.push(x, field.y + P.lie + P.roll * roll, z);
      /* The hollows of it hold the sky's blue. */
      const deep = snowNoise(x / 1.3, z / 1.9, 8.7, 23);
      tone.copy(clean).lerp(hollow, 0.34 * (1 - roll) * deep);
      into.colour.push(tone.r, tone.g, tone.b);
      if (r === rows || c === columns) continue;
      const a = base + r * (columns + 1) + c;
      const b = a + columns + 1;
      into.index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
}

/** Heaped to the left of a line, high at the line and down to the sheet: a drift against a wall. */
function drift(into: Skin, line: readonly Spot[], salt: number, most = 1): void {
  run(
    into,
    line,
    P.drift.stepM,
    (s, _length, at) => {
      const heap = lumps(s + salt * 5, salt) * most * roomFor(at);
      const wide = P.drift.wide * (0.55 + 0.6 * lumps(s, salt + 3));
      return [0, 0.25, 0.6, 1].map((t): Rib => ({
        across: t * wide,
        up: t === 1 ? -0.03 : P.drift.high * heap * (1 - t) ** 1.5,
        shade: t === 0.6 ? 0.3 : 0.06,
      }));
    },
    P.lie,
  );
}

/** Round a thing on the ground, its footprint a hand in from the snow's foot. */
function round(into: Skin, x: number, z: number, wide: number, deep: number, salt: number): void {
  const [w, d] = [wide / 2 - 0.02, deep / 2 - 0.02];
  drift(
    into,
    [
      [x - w, z - d],
      [x + w, z - d],
      [x + w, z + d],
      [x - w, z + d],
      [x - w, z - d],
    ],
    salt,
    0.85,
  );
}

/** What the shovels threw either side of a way. */
function berms(into: Skin, way: PlazaWay, salt: number): void {
  const half = way.width / 2;
  const [dx, dz] = [way.to[0] - way.from[0], way.to[1] - way.from[1]];
  const long = Math.hypot(dx, dz);
  /* Left of the way it runs, as `run` counts it. */
  const [lx, lz] = [dz / long, -dx / long];
  for (const side of [1, -1] as const) {
    run(
      into,
      [way.from, way.to],
      P.berm.stepM,
      (s, _length, [x, z]) => {
        const out = half + 0.3;
        const heap =
          lumps(s, salt + side) * roomFor([x + lx * side * out, z + lz * side * out], way);
        const high = P.berm.high * heap;
        const ribs: Rib[] = [
          { across: side * (half - 0.05), up: high > 0.01 ? 0.004 : -0.03, shade: 0.5 },
          { across: side * (half + 0.12), up: high, shade: 0.05 },
          { across: side * (half + 0.34), up: high * 0.62, shade: 0 },
          { across: side * (half + P.berm.wide), up: -0.02, shade: 0.12 },
        ];
        return side === 1 ? ribs : ribs.reverse();
      },
      P.lie + 0.012,
    );
  }
}

/** What the plough left on a kerb, broken where he crosses. */
function bank(into: Skin, z: number, from: number, to: number, salt: number): void {
  const { x, width } = PLAZA_FLOOR.crossing;
  const gap = width / 2 + 0.6;
  for (const [a, b] of [
    [from, x - gap],
    [x + gap, to],
  ] as const) {
    run(
      into,
      [
        [a, z],
        [b, z],
      ],
      P.kerb.stepM,
      (s, length) => {
        const end = Math.min(1, Math.min(s, length - s) / 1.4);
        const high = P.kerb.high * lumps(s + a, salt) * end;
        const w = P.kerb.wide * (0.7 + 0.5 * lumps(s, salt + 9)) * (0.4 + 0.6 * end);
        return [-0.5, -0.28, 0, 0.24, 0.5].map((t): Rib => ({
          across: t * w,
          up: Math.abs(t) === 0.5 ? -0.1 : high * (t === 0 ? 1 : 0.66),
          shade: t === -0.28 ? 0.28 : 0.04,
        }));
      },
      P.lie,
    );
  }
}

/** What stands on the ground and holds a drift: planters, the kiosk, lamps, bins and the rest that is solid. */
const HOLDS_SNOW: ReadonlySet<string> = new Set([
  'planter-bed',
  'park-lamp',
  'park-bin',
  'sculpture',
  'bike-rack',
]);

export function plazaSnow(): BufferGeometry {
  const skin: Skin = { position: [], colour: [], index: [] };
  for (const field of PLAZA_FLOOR.fields) sheet(skin, field);
  PLAZA_FLOOR.ways.forEach((way, i) => {
    berms(skin, way, i * 7 + 1);
  });
  GLASSWHARF_PLAZA.objects.forEach(({ id, kind, x, z, width, depth }, i) => {
    if (HOLDS_SNOW.has(kind) || id === 'gw-snow-raccoon') round(skin, x, z, width, depth, i);
  });
  /* Round the back and the sides of the kiosk; the counter's side is kept clear. */
  const K = PLAZA_KIOSK;
  const [kw, kd] = [K.depth / 2 + 0.03, K.width / 2 + 0.03];
  drift(
    skin,
    [
      [K.x + kw, K.z + kd],
      [K.x - kw, K.z + kd],
      [K.x - kw, K.z - kd],
      [K.x + kw, K.z - kd],
    ],
    31,
  );
  const { x, z } = WATER_GRID;
  const w = PLAZA_WATER.halfX + PLAZA_WATER.edge + 0.3;
  const d = PLAZA_WATER.halfZ + PLAZA_WATER.edge + 0.3;
  drift(
    skin,
    [
      [x - w, z - d],
      [x + w, z - d],
      [x + w, z + d],
      [x - w, z + d],
      [x - w, z - d],
    ],
    77,
    0.55,
  );
  const [near, far] = PLAZA_FLOOR.fields;
  bank(skin, near.z[1] - 0.15, 0, near.x[1] + 8, 5);
  bank(skin, far.z[0] + 0.1, far.x[0], far.x[1], 11);
  return skinGeometry(skin);
}
