/**
 * Where every street thing in the quarter stands, worked out once.
 *
 * Pure: content in, placements out. The scene draws these lists; the tests
 * hold them to the street (nothing floats, nothing stands inside a
 * building, every bulb is on a tree, a string or a sign).
 */

import { QUARTER_PROPS, QUARTER_STREET, type QuarterBuilding } from '@roomate/content';
import type { Placement } from './Instances.tsx';
import { lampHead } from './sources.ts';

/** The top of the pavement: everything on it stands here. */
export const KERB_TOP = QUARTER_STREET.kerbHeight;

/** A small, repeatable hash: 0 to 1 from a number. */
export function unitHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export interface TreeShape {
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly canopyY: number;
  readonly radius: number;
}

export const TREES: readonly TreeShape[] = QUARTER_PROPS.trees.map((tree, index) => ({
  x: tree.x,
  z: tree.z,
  height: 3.6 + unitHash(index) * 0.8,
  canopyY: 5.7 + unitHash(index + 40) * 0.8,
  radius: 1.55 + unitHash(index + 80) * 0.4,
}));

/** Palms in planters either side of The Deep End's door and Thin Air's lobby. */
export const PALMS: readonly { x: number; z: number; height: number }[] = [
  { x: 4.35, z: -36.6, height: 7.4 },
  { x: 4.35, z: -53.4, height: 8.1 },
  { x: -42.2, z: -9.9, height: 7.8 },
  { x: -33.8, z: -9.9, height: 7.2 },
];

/** Bulbs wound round every tree: up the trunk, then over the crown. */
export function treeBulbs(): Placement[] {
  const out: Placement[] = [];
  TREES.forEach((tree, t) => {
    const trunkBulbs = 16;
    for (let i = 0; i < trunkBulbs; i += 1) {
      const u = i / trunkBulbs;
      const angle = u * Math.PI * 7 + t;
      const r = 0.2 - u * 0.05;
      out.push({
        x: tree.x + Math.cos(angle) * r,
        y: KERB_TOP + 0.5 + u * (tree.height - 0.6),
        z: tree.z + Math.sin(angle) * r,
      });
    }
    const crownBulbs = 54;
    for (let i = 0; i < crownBulbs; i += 1) {
      const a = unitHash(t * 100 + i) * Math.PI * 2;
      /* Mostly the lower and outer crown, where strings hang and show. */
      const v = -0.75 + unitHash(t * 100 + i + 0.5) * 1.35;
      const ring = Math.sqrt(Math.max(0, 1 - v * v));
      out.push({
        x: tree.x + Math.cos(a) * ring * tree.radius * 1.04,
        y: tree.canopyY + v * tree.radius * 0.78,
        z: tree.z + Math.sin(a) * ring * tree.radius * 1.04,
      });
    }
  });
  return out;
}

/** Bulbs up each palm's trunk. */
export function palmBulbs(): Placement[] {
  const out: Placement[] = [];
  PALMS.forEach((palm, p) => {
    const count = 30;
    for (let i = 0; i < count; i += 1) {
      const u = i / count;
      const angle = u * Math.PI * 12 + p;
      out.push({
        x: palm.x + Math.cos(angle) * 0.2,
        y: 0.9 + u * (palm.height - 1.2),
        z: palm.z + Math.sin(angle) * 0.2,
      });
    }
  });
  return out;
}

/** The strings across the mouth of Late Lane, each sagging between the facades. */
export function laneStringBulbs(): Placement[] {
  const out: Placement[] = [];
  const x0 = QUARTER_STREET.laneWestFacade + 0.2;
  const x1 = QUARTER_STREET.laneEastFacade - 0.2;
  for (const z of QUARTER_PROPS.laneBulbs) {
    const count = 30;
    for (let i = 0; i <= count; i += 1) {
      const u = i / count;
      const sag = 4 * u * (1 - u) * 1.1;
      out.push({ x: x0 + (x1 - x0) * u, y: 7.6 - sag, z });
    }
  }
  return out;
}

/** The bulbs of the arch over the lane's mouth. */
export function archBulbs(): Placement[] {
  const out: Placement[] = [];
  const cx = (QUARTER_STREET.laneWestFacade + QUARTER_STREET.laneEastFacade) / 2;
  const half = 6.6;
  for (let i = 0; i <= 40; i += 1) {
    const t = (i / 40) * Math.PI;
    out.push({ x: cx - Math.cos(t) * half, y: 5.4 + Math.sin(t) * 2.4, z: -11.6 });
  }
  return out;
}

export const ARCH = {
  z: -11.6,
  postX: [0.6, 13.4] as const,
  centreX: 7,
  half: 6.6,
  springY: 5.4,
  rise: 2.4,
};

export interface LampColumn {
  readonly base: Placement;
  readonly arm: Placement;
  readonly head: Placement;
}

export function lampColumns(): LampColumn[] {
  return QUARTER_PROPS.lamps.map((lamp) => {
    const head = lampHead(lamp);
    const midX = (lamp.x + head.x) / 2;
    const midZ = (lamp.z + head.z) / 2;
    const along = lamp.face === 'north' || lamp.face === 'south' ? Math.PI / 2 : 0;
    return {
      base: { x: lamp.x, y: KERB_TOP + 3.2, z: lamp.z },
      arm: { x: midX, y: head.y + 0.25, z: midZ, ry: along },
      head: { x: head.x, y: head.y, z: head.z, ry: along },
    };
  });
}

export function bollards(): Placement[] {
  return QUARTER_PROPS.bollards.map((b) => ({ x: b.x, y: KERB_TOP + 0.45, z: b.z }));
}

/** The rope line at The Deep End: brass posts and the red rope between them. */
export function ropeLine(): { posts: Placement[]; ropes: Placement[] } {
  const q = QUARTER_PROPS.deepEndQueue;
  const posts: Placement[] = [];
  const ropes: Placement[] = [];
  const step = 2;
  for (let z = q.zTo; z >= q.zFrom - 0.01; z -= step) {
    posts.push({ x: q.ropeX, y: KERB_TOP + 0.5, z });
    if (z - step >= q.zFrom - 0.01) {
      ropes.push({ x: q.ropeX, y: KERB_TOP + 0.82, z: z - step / 2, sz: step });
    }
  }
  return { posts, ropes };
}

/** A terrace chair's seat, front to back, metres. */
export const CHAIR_DEPTH_M = 0.44;

/** Small Hours' terrace: a rail round three sides, tables, chairs, heaters. */
export function terrace(): {
  rails: Placement[];
  tables: Placement[];
  chairs: Placement[];
  heaters: Placement[];
} {
  const t = QUARTER_PROPS.terrace;
  const [x0, x1] = t.x;
  const [, z1] = t.z;
  const depth = z1 - t.z[0];
  const zMid0 = (t.z[0] + z1) / 2;
  const rails: Placement[] = [];
  for (const y of [0.45, 0.95]) {
    rails.push({ x: (x0 + x1) / 2, y: KERB_TOP + y, z: z1, sx: x1 - x0 });
    rails.push({ x: x0, y: KERB_TOP + y, z: zMid0, ry: Math.PI / 2, sx: depth });
    rails.push({ x: x1, y: KERB_TOP + y, z: zMid0, ry: Math.PI / 2, sx: depth });
  }
  const tables: Placement[] = [];
  const chairs: Placement[] = [];
  const zMid = (t.z[0] + z1) / 2;
  for (const x of t.tables) {
    tables.push({ x, y: KERB_TOP, z: zMid });
    chairs.push({ x: x - 0.62, y: KERB_TOP, z: zMid, ry: Math.PI / 2 });
    chairs.push({ x: x + 0.62, y: KERB_TOP, z: zMid, ry: -Math.PI / 2 });
  }
  const heaters: Placement[] = [
    { x: x0 + 0.4, y: KERB_TOP, z: z1 - 0.4 },
    { x: x1 - 0.4, y: KERB_TOP, z: z1 - 0.4 },
  ];
  return { rails, tables, chairs, heaters };
}

/** Parked cars on both Parade kerbs, leaving the rank, the crossing and the lane mouth clear. */
export function parkedBays(): { x: number; z: number; facing: number }[] {
  const out: { x: number; z: number; facing: number }[] = [];
  const kerb = QUARTER_STREET.paradeKerb - 1.2;
  const clear = (x: number, north: boolean): boolean => {
    if (x > -16.5 && x < -9.5) return false;
    if (north && x > QUARTER_STREET.laneWestKerb - 3 && x < QUARTER_STREET.laneEastKerb + 3) {
      return false;
    }
    if (north && x > QUARTER_PROPS.taxiRank.x[0] - 2 && x < QUARTER_PROPS.taxiRank.x[1] + 2) {
      return false;
    }
    return true;
  };
  for (let x = -86; x < 78; x += 5.5) {
    const skip = unitHash(x) < 0.22;
    if (!skip && clear(x, true)) out.push({ x, z: -kerb, facing: -Math.PI / 2 });
    const skipSouth = unitHash(x + 7) < 0.25;
    if (!skipSouth && clear(x, false)) out.push({ x: x + 2.2, z: kerb, facing: Math.PI / 2 });
  }
  return out;
}

/** Taxis waiting at the rank, nose to tail. */
export function taxiBays(): { x: number; z: number; facing: number }[] {
  const rank = QUARTER_PROPS.taxiRank;
  return [0, 1, 2].map((i) => ({
    x: rank.x[1] - 2.8 - i * 5.4,
    z: rank.z,
    facing: -Math.PI / 2,
  }));
}

const FILLER_WASHES = ['#ffcf8a', '#19e3c8', '#dfe8ff', '#2f8cff', '#9b6bff', '#ffb347', '#39d98a'];
const FILLER_MATERIALS = ['stone', 'render', 'concrete', 'dark-brick', 'red-brick'] as const;

function overlaps(
  a: { x: readonly [number, number]; z: readonly [number, number] },
  b: { x: readonly [number, number]; z: readonly [number, number] },
  gap: number,
): boolean {
  return (
    a.x[0] < b.x[1] + gap && a.x[1] > b.x[0] - gap && a.z[0] < b.z[1] + gap && a.z[1] > b.z[0] - gap
  );
}

/**
 * The city round the quarter, so no view ends in a void: the Parade's
 * facades carried on east and west, and rows of blocks behind both sides,
 * each with side streets between. Same shells and shader as the quarter,
 * so they cost nothing extra to draw. Lane 2's city replaces them when it
 * places Lampside.
 */
export function fillerBuildings(
  quarter: readonly QuarterBuilding[],
  towers: readonly { x: number; z: number; w: number; d: number }[],
): QuarterBuilding[] {
  const taken = [
    ...quarter.map((b) => ({ x: b.x, z: b.z })),
    ...towers.map((t) => ({
      x: [t.x - t.w / 2, t.x + t.w / 2] as const,
      z: [t.z - t.d / 2, t.z + t.d / 2] as const,
    })),
    /* Late Lane and the gable tower's forecourt stay open. */
    { x: [-2, 16] as const, z: [-100, -11] as const },
  ];
  const rows: { z: readonly [number, number]; street: QuarterBuilding['street'] }[] = [
    { z: [-30, -11], street: ['south'] },
    { z: [11, 30], street: ['north'] },
    { z: [-66, -36], street: [] },
    { z: [-104, -72], street: [] },
    { z: [36, 66], street: [] },
    { z: [72, 104], street: [] },
  ];
  const out: QuarterBuilding[] = [];
  let n = 0;
  for (const row of rows) {
    for (let x = -236; x < 236;) {
      const width = 22 + unitHash(n * 3.1) * 14;
      const candidate = { x: [x, x + width] as const, z: row.z };
      x += width + 6 + unitHash(n * 5.7) * 4;
      n += 1;
      if (taken.some((t) => overlaps(candidate, t, 2))) continue;
      const parade = row.street.length > 0;
      out.push({
        id: `filler-${String(n)}`,
        x: candidate.x,
        z: candidate.z,
        storeys: parade ? 5 + Math.floor(unitHash(n * 1.3) * 4) : 6 + Math.floor(unitHash(n) * 9),
        material:
          FILLER_MATERIALS[Math.floor(unitHash(n * 2.2) * FILLER_MATERIALS.length)] ?? 'render',
        wash: FILLER_WASHES[Math.floor(unitHash(n * 4.4) * FILLER_WASHES.length)] ?? '#dfe8ff',
        street: row.street,
        lit: 0.35 + unitHash(n * 6.6) * 0.3,
      });
    }
  }
  return out;
}
