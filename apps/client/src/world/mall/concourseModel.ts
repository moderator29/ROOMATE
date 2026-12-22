/**
 * The ground floor's own furniture (`mall/concourse.ts`), laid into the
 * mall's builder so it costs no draw call beyond the materials it adds: the
 * inlay in the floor, the bin on its plinth behind the rope, the market
 * stalls, the blooms in the planters and the light the shops throw out.
 */

import {
  ATRIUM_PLANTERS,
  CONCOURSE_INLAY,
  CONCOURSE_POOLS,
  CONCOURSE_STALLS,
  DOUGHNUT_SHRINE,
  GALLERY_INLAY,
  LONG_QUEUE,
  MALL_COLUMN_XS,
  MALL_UNITS,
  MALL_VOID,
  ORIGINAL_BIN,
  SHOPFRONT_Z,
  SOCK_MOBILE,
  STALL_SIZE,
  mallLevelY,
  type ConcourseStall,
  type MallLevelId,
} from '@roomate/content';
import { rgb, type Rgb } from './fitKit.ts';
import { buildHallPieces } from './hallPieceModel.ts';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

type Builder = MallBuilder<MallMaterialKey>;
type Corner = readonly [number, number];

const FLAT = -Math.PI / 2;
/** Inlays lie this far over the floor, each a hair above the one it is set in. */
const LAY = 0.004;

/** The same scatter every load: 0 to 1 for a whole number. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

function scaled(colour: Rgb, by: number): Rgb {
  return [colour[0] * by, colour[1] * by, colour[2] * by];
}

/** A disc, or a ring when `inner` is given, squashed and turned as asked. */
function round(
  x: number,
  z: number,
  outer: number,
  inner = 0,
  stretch = 1,
  turn = 0,
  steps = 32,
): Corner[] {
  const at = (r: number, i: number): Corner => {
    const a = (i / steps) * Math.PI * 2;
    const u = Math.cos(a) * r * stretch;
    const v = Math.sin(a) * r;
    return [
      x + u * Math.cos(turn) - v * Math.sin(turn),
      z + u * Math.sin(turn) + v * Math.cos(turn),
    ];
  };
  const out: Corner[] = [];
  for (let i = 0; i < steps; i += 1) {
    if (inner === 0) out.push([x, z], at(outer, i), at(outer, i + 1));
    else
      out.push(
        at(inner, i),
        at(outer, i),
        at(outer, i + 1),
        at(inner, i),
        at(outer, i + 1),
        at(inner, i + 1),
      );
  }
  return out;
}

interface Ribbon {
  readonly x0: number;
  readonly x1: number;
  readonly middle: number;
  readonly sway: number;
  readonly wave: number;
}

/** A band along a weaving line, `from` to `to` metres off its middle. */
function weave(r: Ribbon, side: number, from: number, to: number): Corner[] {
  const { step } = CONCOURSE_INLAY.ribbon;
  const middle = (x: number): number =>
    side * (r.middle + r.sway * Math.sin(((x - r.x0) / r.wave) * Math.PI * 2));
  const out: Corner[] = [];
  for (let x = r.x0; x < r.x1 - 1e-6; x += step) {
    const next = Math.min(x + step, r.x1);
    const [a, b, c, d]: readonly [Corner, Corner, Corner, Corner] = [
      [x, middle(x) + from],
      [next, middle(next) + from],
      [next, middle(next) + to],
      [x, middle(x) + to],
    ];
    out.push(a, b, c, a, c, d);
  }
  return out;
}

/** One ribbon: its colour, a lighter stripe down the middle and a brass line along each edge. */
function ribbonInlay(
  b: Builder,
  r: Ribbon,
  y: number,
  side: number,
  width: number,
  dark: Rgb,
  light: Rgb,
): void {
  const half = width / 2;
  const line = CONCOURSE_INLAY.ribbon.edge / 2;
  b.inlay('mosaic', y + LAY, weave(r, side, -half, half), dark);
  b.inlay('mosaic', y + LAY * 1.6, weave(r, side, -half * 0.22, half * 0.22), light);
  for (const edge of [-half, half])
    b.inlay(
      'mosaic',
      y + LAY * 2,
      weave(r, side, edge - line, edge + line),
      rgb(CONCOURSE_INLAY.colours.edge),
    );
}

/** The galleries' own ribbons, one down each side of the drop, a colour to a floor. */
function galleryInlay(b: Builder): void {
  const g = GALLERY_INLAY;
  for (const level of ['l1', 'l2'] as const)
    for (const side of [-1, 1])
      ribbonInlay(
        b,
        { x0: -29.8, x1: 29.8, middle: g.middle, sway: g.sway, wave: g.wave },
        mallLevelY(level),
        side,
        g.width,
        rgb(g[level].ribbon),
        rgb(g[level].ribbonLight),
      );
  /* A film reel in the floor outside the cinema. */
  const y = mallLevelY('l2');
  const { x, z, radius } = g.reel;
  const blue = rgb(g.l2.ribbon);
  const cream = rgb(CONCOURSE_INLAY.colours.cream);
  b.inlay('mosaic', y + LAY, round(x, z, radius, 0, 1, 0, 48), blue);
  b.inlay('mosaic', y + LAY * 1.6, round(x, z, radius * 0.9, 0, 1, 0, 48), cream);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const at = radius * 0.56;
    b.inlay(
      'mosaic',
      y + LAY * 2,
      round(x + Math.cos(a) * at, z + Math.sin(a) * at, radius * 0.22, 0, 1, 0, 24),
      blue,
    );
  }
  b.inlay('mosaic', y + LAY * 2, round(x, z, radius * 0.16, 0, 1, 0, 24), blue);
  b.inlay(
    'mosaic',
    y + LAY * 2.2,
    round(x, z, radius, radius - 0.08, 1, 0, 48),
    rgb(CONCOURSE_INLAY.colours.edge),
  );
}

/** The two green ribbons edged in brass, the paw inside the doors, and the rounds at the crossings. */
function floorInlay(b: Builder): void {
  const { ribbon, paw, rounds, colours } = CONCOURSE_INLAY;
  const c = {
    ribbon: rgb(colours.ribbon),
    light: rgb(colours.ribbonLight),
    edge: rgb(colours.edge),
    cream: rgb(colours.cream),
    clay: rgb(colours.clay),
    ink: rgb(colours.ink),
  };
  for (const side of [-1, 1]) ribbonInlay(b, ribbon, 0, side, ribbon.width, c.ribbon, c.light);
  /* The paw: a clay ring round a cream round, the print in ink, toes toward the shops. */
  const { x, z, pad, ring, ringWidth } = paw;
  b.inlay('mosaic', LAY, round(x, z, ring, 0, 1, 0, 48), c.cream);
  b.inlay('mosaic', LAY * 1.6, round(x, z, ring, ring - ringWidth * 2.4, 1, 0, 48), c.clay);
  b.inlay('mosaic', LAY * 2.2, round(x, z, ring, ring - ringWidth / 3, 1, 0, 48), c.edge);
  b.inlay('mosaic', LAY * 2, round(x - pad * 0.7, z, pad * 1.25, 0, 0.82), c.ink);
  for (const [i, along] of [0.62, 1.32, 1.32, 0.62].entries()) {
    const across = (i - 1.5) * pad * 0.82;
    b.inlay(
      'mosaic',
      LAY * 2,
      round(x + pad * along, z + across, pad * 0.36, 0, 1.45, across * 0.18, 20),
      c.ink,
    );
  }
  for (const r of rounds) {
    b.inlay('mosaic', LAY, round(r.x, r.z, r.radius), c.clay);
    b.inlay('mosaic', LAY * 1.6, round(r.x, r.z, r.radius * 0.78), c.cream);
    b.inlay('mosaic', LAY * 2, round(r.x, r.z, r.radius * 0.4), c.ribbon);
    b.inlay('mosaic', LAY * 2.2, round(r.x, r.z, r.radius, r.radius - 0.07), c.edge);
  }
}

/** Brass posts at each corner, a slack rope from one to the next. A rope back to the first closes it. */
function ropeRun(
  b: Builder,
  floor: number,
  corners: readonly Corner[],
  height: number,
  velvet: Rgb,
): void {
  corners.forEach((post, i) => {
    const first = corners[0];
    const again =
      i > 0 && first !== undefined && Math.hypot(post[0] - first[0], post[1] - first[1]) < 0.01;
    if (!again) {
      b.cylinder('brass', post[0], floor, post[1], 0.15, 0.03, 14);
      b.cylinder('brass', post[0], floor + 0.03, post[1], 0.022, height, 8);
      b.blob('brass', post[0], floor + height + 0.06, post[1], 0.05, 1, 0, undefined, 1);
    }
    const next = corners[i + 1];
    if (next === undefined) return;
    /* The rope hangs in a curve: short straight lengths, each a bar. */
    const lengths = 6;
    const sag = (t: number): number => floor + height - 0.05 - Math.sin(t * Math.PI) * 0.17;
    const run = Math.hypot(next[0] - post[0], next[1] - post[1]) / lengths;
    for (let k = 0; k < lengths; k += 1) {
      const t0 = k / lengths;
      const t1 = (k + 1) / lengths;
      const rise = sag(t1) - sag(t0);
      const t = (t0 + t1) / 2;
      b.box(
        'goods',
        post[0] + (next[0] - post[0]) * t,
        (sag(t0) + sag(t1)) / 2,
        post[1] + (next[1] - post[1]) * t,
        Math.hypot(run, rise) + 0.02,
        0.045,
        0.045,
        {
          colour: velvet,
          rotY: -Math.atan2(next[1] - post[1], next[0] - post[0]),
          rotZ: Math.atan2(rise, run),
        },
      );
    }
  });
}

/** Level 1's queue: lanes of rope doubling back on themselves, to a shutter that has never gone up. */
function longQueue(b: Builder): void {
  const q = LONG_QUEUE;
  const y = mallLevelY('l1');
  const velvet = rgb(q.velvet);
  const gap = (q.z1 - q.z0) / q.lanes;
  for (let i = 0; i <= q.lanes; i += 1) {
    const z = q.z0 + gap * i;
    /* Each inner rope stops short at alternate ends: that is the way through. */
    const inner = i > 0 && i < q.lanes;
    const x0 = q.x0 + (inner && i % 2 === 0 ? 0.95 : 0);
    const x1 = q.x1 - (inner && i % 2 === 1 ? 0.95 : 0);
    const posts = 5;
    ropeRun(
      b,
      y,
      Array.from({ length: posts }, (_, k): Corner => [x0 + ((x1 - x0) * k) / (posts - 1), z]),
      q.postHeight,
      velvet,
    );
  }
  /* The ticket machine at the far end, still giving out numbers. */
  b.softBox('goods', q.x1 - 0.1, y + 0.55, q.z1 + 0.32, 0.34, 1.1, 0.24, 0.03, {
    colour: rgb('#d9573d'),
  });
  b.box('goodsGlow', q.x1 - 0.1, y + 0.88, q.z1 + 0.19, 0.24, 0.18, 0.02, {
    colour: rgb('#ffe2a0'),
  });
  /* The board at the mouth of the maze. */
  b.cylinder('brass', q.x0 - 0.3, y, q.z0 + 0.1, 0.17, 0.03, 16);
  b.cylinder('brass', q.x0 - 0.3, y + 0.03, q.z0 + 0.1, 0.022, 1.25, 8);
}

/** Level 2's: the doughnut where it fell, taped off, with flowers and candles. */
function doughnutShrine(b: Builder): void {
  const d = DOUGHNUT_SHRINE;
  const y = mallLevelY('l2');
  const { x, z } = d;
  /* Chalk round it, a warm light on it, and the thing itself, icing down. */
  b.inlay('paint', y + LAY * 2.4, round(x, z, 0.46, 0.42), undefined);
  b.card('warmPool', x, y + 0.03, z, 3.2, 3.2, 0, FLAT, {
    colour: scaled(rgb(CONCOURSE_POOLS.plinth.colour), CONCOURSE_POOLS.plinth.strength),
  });
  b.ring('goods', x, y + 0.055, z, 0.16, 0.075, 0.7, 0.1, rgb(d.sponge), 22, 10);
  b.ring('goods', x, y + 0.085, z, 0.16, 0.07, 0.62, 0.1, rgb(d.icing), 22, 10);
  for (let i = 0; i < 12; i += 1) {
    const a = i * 2.4;
    const r = 0.13 + hash(i) * 0.06;
    b.box('goods', x + Math.cos(a) * r, y + 0.135, z + Math.sin(a) * r, 0.035, 0.012, 0.012, {
      colour: BLOOMS[i % BLOOMS.length] ?? ([1, 1, 1] as const),
      rotY: a * 3,
    });
  }
  ropeRun(
    b,
    y,
    [
      [x - d.tape, z - d.tape],
      [x + d.tape, z - d.tape],
      [x + d.tape, z + d.tape],
      [x - d.tape, z + d.tape],
      [x - d.tape, z - d.tape],
    ],
    0.62,
    rgb('#f2c230'),
  );
  /* Flowers leant along the shop side and candles that have been there a while. */
  for (let i = 0; i < 7; i += 1)
    bunch(b, x - 0.8 + i * 0.27, y + 0.12, z + 0.72 + hash(i) * 0.14, i * 7 + 3, 1.15);
  for (let i = 0; i < 9; i += 1) {
    const a = 3.5 + i * 0.36;
    const cx = x + Math.cos(a) * 0.72;
    const cz = z + Math.sin(a) * 0.66;
    const h = 0.08 + hash(i + 20) * 0.12;
    b.cylinder('paint', cx, y, cz, 0.04, h, 10);
    b.blob('lightLine', cx, y + h + 0.03, cz, 0.018, 1.9, 0, undefined, 0);
  }
  /* The framed portrait on its easel. */
  b.softBox('timber', x + 0.72, y + 0.62, z + 0.5, 0.5, 0.56, 0.04, 0.012, { rotY: 0.5 });
  for (const dx of [-0.17, 0.17])
    b.box('timber', x + 0.72 + dx, y + 0.18, z + 0.5 - dx * 0.5, 0.03, 0.4, 0.03);
}

/** The bin on its plinth: ribbed zinc, a lid sat a little open, brass posts and a slack red rope. */
function originalBin(b: Builder): void {
  const o = ORIGINAL_BIN;
  const { x, z } = o;
  b.softBox('marbleDark', x, 0.06, z, o.plinth + 0.24, 0.12, o.plinth + 0.24, 0.02);
  b.softBox('marble', x, 0.12 + o.plinthHeight / 2, z, o.plinth, o.plinthHeight, o.plinth, 0.03);
  const base = 0.12 + o.plinthHeight;
  const { radius, height } = o.bin;
  b.cylinder('steel', x, base, z, radius * 0.86, height, 24, { radiusTop: radius });
  for (const up of [0.08, 0.34, 0.62])
    b.ring(
      'steel',
      x,
      base + height * up,
      z,
      radius * (0.875 + up * 0.14),
      0.014,
      1,
      0,
      undefined,
      24,
      5,
    );
  /* The lid, tipped the way he left it, with its handle. */
  b.cylinder('steel', x + 0.02, base + height + 0.05, z, radius * 1.1, 0.05, 24, {
    radiusTop: radius * 0.72,
  });
  b.ring(
    'steel',
    x + 0.02,
    base + height + 0.06,
    z,
    radius * 1.1,
    0.016,
    1,
    0.16,
    undefined,
    24,
    5,
  );
  b.softBox('darkMetal', x + 0.02, base + height + 0.13, z, 0.16, 0.035, 0.04, 0.015);
  /* A bit of peel nobody has been allowed to touch. */
  b.softBox('goods', x - radius * 0.8, base + height + 0.03, z + 0.05, 0.16, 0.03, 0.07, 0.012, {
    colour: rgb('#e8b83a'),
    rotZ: -0.7,
  });
  const { rope } = o;
  ropeRun(
    b,
    0,
    [
      [x - rope, z - rope],
      [x + rope, z - rope],
      [x + rope, z + rope],
      [x - rope, z + rope],
      [x - rope, z - rope],
    ],
    o.postHeight,
    rgb(o.velvet),
  );
  /* The brass plaque's stand, in front; its words are `ConcourseNotes.tsx`. */
  b.box('darkMetal', x - o.rope - 0.32, 0.4, z - 0.45, 0.03, 0.8, 0.03);
  const p = CONCOURSE_POOLS.plinth;
  b.card('warmPool', x, 0.03, z, p.radius * 2, p.radius * 2, 0, FLAT, {
    colour: scaled(rgb(p.colour), p.strength),
  });
}

/** A striped awning on four posts over a timber counter. */
function stallFrame(b: Builder, stall: ConcourseStall): void {
  const { x, z, faces } = stall;
  const { width, depth, counter, awning } = STALL_SIZE;
  const front = z + (faces * depth) / 2;
  b.softBox('timber', x, counter / 2 + 0.03, z, width, counter - 0.06, depth, 0.03);
  b.softBox(
    'slatWall',
    x,
    counter / 2,
    front - faces * 0.01,
    width - 0.1,
    counter - 0.14,
    0.05,
    0.02,
  );
  b.softBox('marble', x, counter + 0.015, z, width + 0.1, 0.045, depth + 0.12, 0.018);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.cylinder(
        'brass',
        x + sx * (width / 2 - 0.04),
        counter,
        z + sz * (depth / 2 - 0.04),
        0.022,
        awning - counter,
        8,
      );
  const stripes = 9;
  const [first, second] = [rgb(stall.stripes[0]), rgb(stall.stripes[1])];
  const over = width + 0.5;
  for (let i = 0; i < stripes; i += 1) {
    const w = over / stripes;
    const sx = x - over / 2 + w * (i + 0.5);
    const colour = i % 2 === 0 ? first : second;
    /* A shallow pitched roof of cloth, and a scallop hanging off each side of it. */
    for (const side of [-1, 1]) {
      const slope = depth / 2 + 0.34;
      const steps = 3;
      for (let k = 0; k < steps; k += 1) {
        const t = (k + 0.5) / steps;
        b.box(
          'goods',
          sx,
          awning + 0.36 * (1 - t * t) + 0.02,
          z + side * slope * t,
          w,
          0.05 + 0.07 * t,
          slope / steps + 0.02,
          { colour },
        );
      }
      b.box('goods', sx, awning - 0.08, z + side * slope, w * 0.96, 0.2, 0.03, { colour });
    }
  }
  b.box('lightLine', x, awning + 0.02, z, width - 0.2, 0.02, 0.05);
  /* The board its name is painted on (`ConcourseNotes.tsx`). */
  b.softBox('darkMetal', x, awning + 0.62, z, width * 0.94, 0.48, 0.07, 0.02);
  const p = CONCOURSE_POOLS.stall;
  b.card('warmPool', x, 0.03, z + faces * 0.7, p.radius * 2, p.radius * 2, 0, FLAT, {
    colour: scaled(rgb(p.colour), p.strength),
  });
}

const BLOOMS = ['#e2573f', '#f2b43c', '#f4e9d2', '#e58aa6', '#8e5aa8', '#f07f3a'].map(rgb);

/** A bunch: stems hidden by a ruff of leaf, five or six heads. */
function bunch(b: Builder, x: number, y: number, z: number, seed: number, size = 1): void {
  const colour = BLOOMS[Math.floor(hash(seed) * BLOOMS.length)] ?? ([1, 1, 1] as const);
  b.blob('leafDark', x, y, z, 0.13 * size, 0.7, seed, undefined, 0);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + seed;
    const r = (i === 0 ? 0 : 0.105) * size;
    b.blob(
      'goods',
      x + Math.cos(a) * r,
      y + (0.1 + hash(seed + i) * 0.06) * size,
      z + Math.sin(a) * r,
      0.062 * size,
      0.8,
      a,
      scaled(colour, 0.82 + hash(seed * 3 + i) * 0.3),
      0,
    );
  }
}

/** Buckets of cut flowers stepped up the counter and down onto the floor in front. */
function flowerStall(b: Builder, stall: ConcourseStall): void {
  const { x, z, faces } = stall;
  const { width, counter, depth } = STALL_SIZE;
  const rows = [
    { y: 0, out: depth / 2 + 0.28, count: 6 },
    { y: counter + 0.04, out: 0.3, count: 6 },
    { y: counter + 0.26, out: -0.12, count: 5 },
  ];
  b.softBox('timber', x, counter + 0.14, z - faces * 0.2, width - 0.3, 0.2, 0.42, 0.02);
  rows.forEach((row, r) => {
    for (let i = 0; i < row.count; i += 1) {
      const bx = x - width / 2 + 0.2 + (i * (width - 0.4)) / (row.count - 1);
      const bz = z + faces * row.out;
      b.cylinder('steel', bx, row.y, bz, 0.085, 0.22, 10, { radiusTop: 0.12 });
      bunch(b, bx, row.y + 0.27, bz, r * 17 + i * 5 + 1, 1.15);
    }
  });
}

/** Balloons in a bobbing-looking cloud over the stall, each on its string to the rail. */
function balloonStall(b: Builder, stall: ConcourseStall): void {
  const { x, z, faces } = stall;
  const { counter, awning } = STALL_SIZE;
  for (let i = 0; i < 16; i += 1) {
    const bx = x + (hash(i) - 0.5) * 2.3;
    const bz = z + (hash(i + 40) - 0.5) * 1.1 + faces * 0.3;
    const by = awning + 1.35 + hash(i + 80) * 1.35;
    const colour = BLOOMS[i % BLOOMS.length] ?? ([1, 1, 1] as const);
    b.blob('mosaic', bx, by, bz, 0.23, 1.18, i, colour, 2);
    b.box('paint', bx, (by - 0.27 + awning + 0.9) / 2, bz, 0.008, by - 0.27 - awning - 0.9, 0.008);
  }
  /* A gas bottle at the side, and a tray of flat ones on the counter. */
  b.cylinder('mosaic', x + 0.95, 0, z + faces * 0.85, 0.15, 0.8, 16, { colour: rgb('#d9573d') });
  b.blob('mosaic', x + 0.95, 0.82, z + faces * 0.85, 0.15, 0.7, 0, rgb('#d9573d'), 2);
  b.cylinder('brass', x + 0.95, 0.9, z + faces * 0.85, 0.035, 0.14, 8);
  for (let i = 0; i < 9; i += 1)
    b.softBox(
      'goods',
      x - 0.8 + i * 0.15,
      counter + 0.06,
      z + faces * (0.22 + hash(i + 9) * 0.16),
      0.11,
      0.03,
      0.17,
      0.014,
      { colour: BLOOMS[i % BLOOMS.length] ?? ([1, 1, 1] as const), rotY: hash(i) * 2 },
    );
}

/** Two low chairs at a mirror, brushes in jars, and a hood drier that has seen some tails. */
function tailStall(b: Builder, stall: ConcourseStall): void {
  const { x, z, faces } = stall;
  const { width, counter, depth } = STALL_SIZE;
  const back = z - faces * (depth / 2 - 0.06);
  b.softBox('brass', x, counter + 0.55, back, width - 0.5, 0.92, 0.05, 0.02);
  b.box('steel', x, counter + 0.55, back + faces * 0.03, width - 0.62, 0.8, 0.01);
  for (let i = 0; i < 9; i += 1)
    b.blob(
      'lightLine',
      x - (width - 0.5) / 2 + (i * (width - 0.5)) / 8,
      counter + 1.03,
      back + faces * 0.05,
      0.035,
      1,
      0,
      undefined,
      1,
    );
  for (let i = 0; i < 7; i += 1) {
    const jx = x - 0.9 + i * 0.3;
    const colour = BLOOMS[(i * 2) % BLOOMS.length] ?? ([1, 1, 1] as const);
    b.cylinder('goods', jx, counter + 0.04, z, 0.05, 0.14 + hash(i) * 0.08, 10, { colour });
    b.box('timber', jx, counter + 0.28, z, 0.018, 0.2, 0.018, { rotZ: (hash(i + 3) - 0.5) * 0.5 });
  }
  for (const side of [-1, 1]) {
    const cx = x + side * 0.62;
    const cz = z + faces * (depth / 2 + 0.6);
    b.cylinder('steel', cx, 0, cz, 0.2, 0.03, 18);
    b.cylinder('steel', cx, 0.03, cz, 0.035, 0.2, 10);
    b.softBox('goods', cx, 0.265, cz, 0.44, 0.09, 0.4, 0.04, { colour: rgb('#b8433a') });
    b.softBox('goods', cx, 0.5, cz + faces * 0.19, 0.44, 0.4, 0.07, 0.035, {
      colour: rgb('#b8433a'),
    });
  }
}

/** Colour in the planters: drifts of low bloom inside the stone rim. */
function planterBlooms(b: Builder): void {
  ATRIUM_PLANTERS.forEach((r, p) => {
    const count = Math.round((r.x1 - r.x0) * 4.5);
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      for (const [side, z] of [r.z0 + 0.5, r.z1 - 0.5].entries()) {
        const seed = p * 100 + i * 2 + side;
        bunch(
          b,
          r.x0 + 0.45 + t * (r.x1 - r.x0 - 0.9),
          0.56,
          z + (hash(seed) - 0.5) * 0.24,
          seed,
          1.25,
        );
      }
    }
  });
}

/** What the lit fronts throw on the floor, and a dark bronze foot with a brass collar on every column. */
function lightAndColumns(b: Builder): void {
  const p = CONCOURSE_POOLS.shop;
  const glow = { colour: scaled(rgb(p.colour), p.strength) };
  for (const unit of MALL_UNITS) {
    if (unit.level !== 'g' || unit.brandId === null) continue;
    if (unit.side === 'east') {
      b.card(
        'warmPool',
        30 - p.reach * 0.3,
        0.02,
        0,
        p.reach * 2,
        SHOPFRONT_Z * 1.8,
        0,
        FLAT,
        glow,
      );
      continue;
    }
    const z = (unit.side === 'south' ? -1 : 1) * (SHOPFRONT_Z - p.reach * 0.3);
    b.card(
      'warmPool',
      (unit.x0 + unit.x1) / 2,
      0.02,
      z,
      unit.x1 - unit.x0,
      p.reach * 2,
      0,
      FLAT,
      glow,
    );
  }
  for (const x of MALL_COLUMN_XS)
    for (const z of [MALL_VOID.z0 - 1, MALL_VOID.z1 + 1]) {
      b.cylinder('marbleDark', x, 0, z, 0.4, 0.62, 16);
      b.cylinder('brass', x, 0.62, z, 0.405, 0.05, 16);
      b.cylinder('brass', x, 3.05, z, 0.375, 0.04, 16);
    }
}

/** The ring the socks hang from, and the wire each hangs by is `SockMobile.tsx`'s. */
function sculptureFrame(b: Builder): void {
  const m = SOCK_MOBILE;
  b.ring('brass', m.x, m.high + 0.95, m.z, m.radiusHigh, 0.035, 1, 0, undefined, 48, 6);
  b.ring('brass', m.x, m.high + 0.95, m.z, m.radiusLow, 0.03, 1, 0, undefined, 32, 6);
}

/** `floor` is the one the player is on: what stands on the others is laid plainly. */
export function buildConcourse(b: Builder, floor?: MallLevelId): void {
  const on = (level: MallLevelId, lay: () => void): void => {
    if (floor === undefined || floor === level) lay();
    else b.plainly(lay);
  };
  floorInlay(b);
  lightAndColumns(b);
  sculptureFrame(b);
  galleryInlay(b);
  on('g', () => {
    buildHallPieces(b, 'g');
    planterBlooms(b);
    originalBin(b);
    for (const stall of CONCOURSE_STALLS) {
      stallFrame(b, stall);
      if (stall.kind === 'flowers') flowerStall(b, stall);
      else if (stall.kind === 'balloons') balloonStall(b, stall);
      else tailStall(b, stall);
    }
  });
  on('l1', () => {
    buildHallPieces(b, 'l1');
    longQueue(b);
  });
  on('l2', () => {
    buildHallPieces(b, 'l2');
    doughnutShrine(b);
  });
}
