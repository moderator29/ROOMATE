/**
 * The Deep End's room as geometry (`DEEP_END_HALL`): the deck and the
 * drained pool, the tiled walls and the vault, the dive tower with the DJ's
 * desk and laptop, the bar with its taps and the back bar's bottles, the
 * booths in the old cubicles, the lifebuoys, the exit sign, the coat check
 * and the neon wave. Merged by
 * material, so the whole room is a handful of draw calls; UVs in metres so
 * the tile pictures lay at their real size.
 */

import { CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { DEEP_END_HALL } from '@roomate/content';
import { Structure } from '../../airport/buildings/structure.ts';

export type HallSlot =
  | 'wallTile'
  | 'poolTile'
  | 'deck'
  | 'coping'
  | 'plaster'
  | 'vault'
  | 'stripe'
  | 'lane'
  | 'accent'
  | 'brass'
  | 'barTop'
  | 'barFront'
  | 'velvet'
  | 'concrete'
  | 'rail'
  | 'black'
  | 'window'
  | 'candle'
  | 'bottleGreen'
  | 'bottleAmber'
  | 'bottleClear'
  | 'bottleDark'
  | 'buoyRed'
  | 'buoyWhite'
  | 'exit'
  | 'screen';

const H = DEEP_END_HALL;
const L = H.halfLength;
const W = H.halfWidth;
/** The street door's opening, metres high. */
const DOOR_H = 2.7;
const P = H.pool;

function deckAndPool(s: Structure<HallSlot>): void {
  const t = 0.1;
  const c = P.coping;
  /* The deck, round the pool opening. */
  s.box('deck', [0, -t / 2, (-W + P.z0 - c) / 2], [L * 2, t, W + P.z0 - c]);
  s.box('deck', [0, -t / 2, (W + P.z1 + c) / 2], [L * 2, t, W - P.z1 - c]);
  s.box('deck', [(-L + P.x0 - c) / 2, -t / 2, 0], [L + P.x0 - c, t, P.z1 - P.z0 + 2 * c]);
  s.box('deck', [(L + P.x1 + c) / 2, -t / 2, 0], [L - P.x1 - c, t, P.z1 - P.z0 + 2 * c]);
  /* The coping: a pale stone rim, a touch proud of the deck. */
  const cx = (P.x0 + P.x1) / 2;
  const lx = P.x1 - P.x0 + 2 * c;
  s.box('coping', [cx, 0.02, P.z0 - c / 2], [lx, 0.06, c]);
  s.box('coping', [cx, 0.02, P.z1 + c / 2], [lx, 0.06, c]);
  s.box('coping', [P.x0 - c / 2, 0.02, 0], [c, 0.06, P.z1 - P.z0]);
  s.box('coping', [P.x1 + c / 2, 0.02, 0], [c, 0.06, P.z1 - P.z0]);
  /* The pool: its floor and four walls, tiled aqua. */
  const d = P.depth;
  s.box('poolTile', [cx, -d - 0.05, 0], [P.x1 - P.x0, 0.1, P.z1 - P.z0]);
  s.box('poolTile', [cx, -d / 2, P.z0 - 0.05], [P.x1 - P.x0, d, 0.1]);
  s.box('poolTile', [cx, -d / 2, P.z1 + 0.05], [P.x1 - P.x0, d, 0.1]);
  s.box('poolTile', [P.x0 - 0.05, -d / 2, 0], [0.1, d, P.z1 - P.z0]);
  s.box('poolTile', [P.x1 + 0.05, -d / 2, 0], [0.1, d, P.z1 - P.z0]);
  /* The lane lines on the floor, lit from below, with their T at each end. */
  const lane = (P.z1 - P.z0) / P.lanes;
  for (let i = 1; i < P.lanes; i += 1) {
    const z = P.z0 + i * lane;
    s.box('lane', [cx, -d + 0.006, z], [P.x1 - P.x0 - 1.6, 0.012, 0.16]);
    for (const x of [P.x0 + 0.8, P.x1 - 0.8]) s.box('lane', [x, -d + 0.006, z], [0.16, 0.012, 0.8]);
  }
  /* The pool's own lamps, round, along both long walls just under the edge. */
  for (let x = P.x0 + 1.2; x < P.x1 - 0.5; x += 2.2) {
    for (const z of [P.z0 + 0.005, P.z1 - 0.005])
      s.cylinder('lane', [x, -0.5, z], 0.11, 0.11, 0.02, 14);
  }
  /* Wide steps down into the shallow end: each a rise lower and a tread further in. */
  const rise = d / H.steps.count;
  const run = 0.42;
  for (let k = 0; k < H.steps.count - 1; k += 1) {
    const top = -(k + 1) * rise;
    s.box('poolTile', [P.x0 + (k + 0.5) * run, (top - d) / 2, 0], [run, top + d, H.steps.width]);
  }
  /* Ladders at the deep end, both sides. */
  for (const z of [P.z0 + 0.6, P.z1 - 0.6]) {
    for (const dz of [-0.22, 0.22]) {
      s.cylinder('rail', [P.x1 - 0.12, -d, z + dz], 0.025, 0.025, d + 0.9, 10);
      s.box('rail', [P.x1 - 0.35, 0.9, z + dz], [0.5, 0.05, 0.05]);
      s.cylinder('rail', [P.x1 - 0.58, -0.05, z + dz], 0.025, 0.025, 0.95, 10);
    }
    for (let k = 1; k <= 3; k += 1)
      s.box('rail', [P.x1 - 0.14, -d + k * 0.3, z], [0.08, 0.03, 0.44]);
  }
}

/** Whole from every side: four walls to the springing, and the vault over them. */
function walls(s: Structure<HallSlot>): void {
  const hgt = H.wallHeight;
  const dado = H.dadoM;
  const t = 0.3;
  /* The long walls. */
  for (const z of [-W - t / 2, W + t / 2]) {
    s.box('wallTile', [0, dado / 2, z], [L * 2, dado, t]);
    s.box('stripe', [0, dado + 0.06, z + (z < 0 ? 0.16 : -0.16)], [L * 2, 0.12, 0.02]);
    s.box('plaster', [0, dado + (hgt - dado) / 2, z], [L * 2, hgt - dado, t]);
  }
  /* The end walls: the door in the west one. */
  const door = H.door;
  const side = (W * 2 - door.width) / 2;
  const doorH = DOOR_H;
  for (const sign of [-1, 1]) {
    const z = sign * (door.width / 2 + side / 2);
    s.box('wallTile', [-L - t / 2, dado / 2, z], [t, dado, side]);
  }
  s.box(
    'wallTile',
    [-L - t / 2, (doorH + dado) / 2, 0],
    [t, Math.max(0.01, dado - doorH), door.width],
  );
  s.box('plaster', [-L - t / 2, doorH + (hgt - doorH) / 2, 0], [t, hgt - doorH, W * 2]);
  for (const sign of [-1, 1]) {
    s.box(
      'plaster',
      [-L - t / 2, dado + (doorH - dado) / 2, sign * (door.width / 2 + side / 2)],
      [t, doorH - dado, side],
    );
  }
  /* The door's frame, lit in the venue's cyan. */
  s.box('stripe', [-L + 0.02, doorH + 0.05, 0], [0.04, 0.08, door.width + 0.2]);
  for (const sign of [-1, 1])
    s.box('stripe', [-L + 0.02, doorH / 2, sign * (door.width / 2 + 0.06)], [0.04, doorH, 0.08]);
  s.box('wallTile', [L + t / 2, dado / 2, 0], [t, dado, W * 2]);
  s.box('plaster', [L + t / 2, dado + (hgt - dado) / 2, 0], [t, hgt - dado, W * 2]);
  /* Pilasters along the long walls, and the vault's ribs over them. */
  const bays = H.windows.count;
  const pitch = (L * 2) / bays;
  for (let i = 0; i <= bays; i += 1) {
    const x = -L + i * pitch;
    for (const z of [-W + 0.12, W - 0.12]) {
      s.box('wallTile', [x, dado / 2, z], [0.5, dado, 0.3]);
      s.box('plaster', [x, dado + (hgt - dado) / 2, z], [0.42, hgt - dado, 0.26]);
    }
    s.vault('concrete', x - 0.18, x + 0.18, -W, W, hgt - 0.04, H.vaultRise, 18);
  }
  /* The high arched windows between the pilasters, dark with the night. */
  for (let i = 0; i < bays; i += 1) {
    const x = -L + (i + 0.5) * pitch;
    for (const z of [-W + 0.02, W - 0.02]) {
      const w = H.windows;
      s.box('window', [x, w.sillY + w.height / 2, z], [w.width, w.height, 0.04]);
      s.cylinder('window', [x, w.sillY + w.height - 0.02, z], w.width / 2, w.width / 2, 0.04, 20);
      s.box(
        'rail',
        [x, w.sillY + w.height / 2, z + (z < 0 ? 0.04 : -0.04)],
        [0.05, w.height, 0.03],
      );
      s.box(
        'rail',
        [x, w.sillY + w.height * 0.5, z + (z < 0 ? 0.04 : -0.04)],
        [w.width, 0.05, 0.03],
      );
      s.box('coping', [x, w.sillY - 0.05, z + (z < 0 ? 0.1 : -0.1)], [w.width + 0.2, 0.1, 0.22]);
    }
  }
  /* The vault, and the end walls' lunettes under it, in thin courses. */
  s.vault('vault', -L, L, -W, W, hgt, H.vaultRise, 24);
  const courses = 14;
  for (let k = 0; k < courses; k += 1) {
    const y0 = (k / courses) * H.vaultRise;
    const span = 2 * W * Math.sqrt(Math.max(0, 1 - (y0 + H.vaultRise / courses / 2) / H.vaultRise));
    for (const x of [-L - t / 2, L + t / 2]) {
      s.box(
        'plaster',
        [x, hgt + y0 + H.vaultRise / courses / 2, 0],
        [t, H.vaultRise / courses + 0.01, span],
      );
    }
  }
}

function tower(s: Structure<HallSlot>): void {
  const tw = H.tower;
  const y = tw.platformY;
  const x0 = tw.x - tw.platformW / 2;
  /* Two concrete legs, the platform slab and its rail. */
  for (const z of [-0.9, 0.9]) s.box('concrete', [tw.x + 0.6, y / 2, z], [0.5, y, 0.5]);
  s.box('concrete', [tw.x, y - 0.12, 0], [tw.platformW, 0.24, tw.platformD]);
  s.box('coping', [tw.x, y + 0.01, 0], [tw.platformW - 0.1, 0.02, tw.platformD - 0.1]);
  for (const z of [-tw.platformD / 2, tw.platformD / 2]) {
    s.box('rail', [tw.x, y + 1.0, z], [tw.platformW, 0.05, 0.05]);
    for (let k = 0; k <= 4; k += 1)
      s.cylinder('rail', [x0 + (k * tw.platformW) / 4, y, z], 0.025, 0.025, 1.0, 8);
  }
  /* Steps up the back, against the east wall. */
  for (let i = 0; i < 9; i += 1) {
    s.box(
      'concrete',
      [tw.x + tw.platformW / 2 + 0.3, (y * (i + 1)) / 10, -tw.platformD / 2 - 0.5 + 0],
      [0.6, 0.08, 0.9],
    );
  }
  /* The springboard, out over the deep end. */
  s.box('coping', [x0 - tw.boardM / 2, y + 0.1, 0], [tw.boardM, 0.06, 0.55]);
  /* The DJ's desk: a black table, the decks and the mixer, a lit front in the venue's pink. */
  s.box('black', [x0 + 0.6, y + 0.5, 0], [0.7, 1.0, 1.9]);
  s.box('accent', [x0 + 0.24, y + 0.5, 0], [0.02, 0.08, 1.8]);
  for (const z of [-0.55, 0.55]) s.cylinder('rail', [x0 + 0.6, y + 1.0, z], 0.17, 0.17, 0.03, 20);
  s.box('rail', [x0 + 0.6, y + 1.02, 0], [0.3, 0.04, 0.34]);
  /* The laptop on the desk, its lid up towards the DJ and its screen lit. */
  s.box('black', [x0 + 0.68, y + 1.015, -0.95], [0.26, 0.02, 0.34]);
  s.box('black', [x0 + 0.82, y + 1.13, -0.95], [0.02, 0.22, 0.34]);
  s.box('screen', [x0 + 0.835, y + 1.13, -0.95], [0.005, 0.19, 0.3]);
  /* Speaker stacks either side of the tower, on the deck. */
  for (const z of [-2.6, 2.6]) {
    for (let k = 0; k < 2; k += 1) {
      s.box('black', [tw.x - 0.6, 0.6 + k * 1.2, z], [0.9, 1.18, 0.9]);
      s.cylinder('concrete', [tw.x - 1.06, 0.6 + k * 1.2 - 0.18, z], 0.26, 0.26, 0.02, 20);
    }
  }
}

function bar(s: Structure<HallSlot>): void {
  const b = H.bar;
  const len = b.x1 - b.x0;
  const cx = (b.x0 + b.x1) / 2;
  s.box('barFront', [cx, (b.height - 0.06) / 2, b.z], [len, b.height - 0.06, b.depth]);
  s.box('barTop', [cx, b.height - 0.03, b.z + 0.05], [len + 0.2, 0.06, b.depth + 0.25]);
  s.box('accent', [cx, b.height - 0.11, b.z + b.depth / 2 + 0.01], [len, 0.03, 0.01]);
  s.cylinder('brass', [b.x0, 0.18, b.z + b.depth / 2 + 0.18], 0.025, 0.025, 0.01, 8);
  s.box('brass', [cx, 0.18, b.z + b.depth / 2 + 0.18], [len, 0.05, 0.05]);
  /* The back bar: a mirror, three lit shelves, a cabinet under them. */
  s.box('barFront', [cx, 0.5, b.backZ], [len, 1.0, 0.5]);
  s.box('barTop', [cx, 1.02, b.backZ], [len, 0.04, 0.52]);
  s.box('window', [cx, 1.95, b.backZ - 0.2], [len, 1.6, 0.02]);
  for (const y of [1.45, 1.95, 2.45]) {
    s.box('rail', [cx, y, b.backZ - 0.05], [len, 0.03, 0.3]);
    s.box('stripe', [cx, y + 0.02, b.backZ - 0.18], [len, 0.015, 0.02]);
  }
  /* Stools along the front. */
  for (let x = b.x0 + 0.7; x < b.x1 - 0.3; x += 1.05) {
    s.cylinder('brass', [x, 0, b.z + b.depth / 2 + 0.55], 0.03, 0.05, 0.72, 10);
    s.cylinder('velvet', [x, 0.72, b.z + b.depth / 2 + 0.55], 0.2, 0.18, 0.08, 16);
  }
}

function booths(s: Structure<HallSlot>): void {
  const b = H.booths;
  for (let i = 0; i < b.count; i += 1) {
    const x0 = b.x0 + i * b.pitch;
    const cx = x0 + b.pitch / 2;
    /* The old cubicle walls, tiled, between the booths. */
    s.box('wallTile', [x0, 0.8, W - b.depth / 2], [0.12, 1.6, b.depth]);
    s.box('brass', [x0, 1.62, W - b.depth / 2], [0.14, 0.04, b.depth]);
    /* A U of velvet: the back, two sides. */
    s.box('velvet', [cx, b.seatY / 2, W - 0.35], [b.pitch - 0.3, b.seatY, 0.6]);
    const back = b.backY - b.seatY;
    s.box('velvet', [cx, b.seatY + back / 2, W - 0.12], [b.pitch - 0.3, back, 0.18]);
    s.box('velvet', [x0 + 0.38, b.seatY / 2, W - 1.1], [0.5, b.seatY, 0.9]);
    /* A small table and its candle. */
    s.cylinder('brass', [cx, 0, W - 1.25], 0.04, 0.12, b.tableY - 0.04, 10);
    s.cylinder('barTop', [cx, b.tableY - 0.04, W - 1.25], 0.38, 0.38, 0.04, 20);
    s.cylinder('candle', [cx, b.tableY, W - 1.25], 0.035, 0.035, 0.09, 10);
  }
  /* The rope between the booths and the deck, at the far end. */
  for (const x of [2.6, 4.6]) s.cylinder('brass', [x, 0, 5.4], 0.04, 0.06, 0.95, 10);
  s.box('velvet', [3.6, 0.82, 5.4], [2.0, 0.06, 0.06]);
}

const BOTTLES: readonly HallSlot[] = ['bottleGreen', 'bottleAmber', 'bottleClear', 'bottleDark'];

/** A stable pick for the nth bottle, so the shelves are mixed but never shuffle. */
function bottleSlot(n: number): HallSlot {
  const pick = BOTTLES[(n * 7 + (n >> 2)) % BOTTLES.length];
  return pick ?? 'bottleClear';
}

/** A row of bottles on the back bar's top (the shelves' are `Bottles` in DeepEndHall), and the beer taps on the bar. */
function bottles(s: Structure<HallSlot>): void {
  const b = H.bar;
  let n = 0;
  for (const shelf of [1.06]) {
    for (let x = b.x0 + 0.25; x < b.x1 - 0.2; x += 0.16) {
      n += 1;
      if (n % 9 === 4) continue;
      const tall = 0.24 + ((n * 13) % 5) * 0.025;
      const slot = bottleSlot(n);
      s.cylinder(slot, [x, shelf, b.backZ - 0.05], 0.04, 0.045, tall * 0.7, 10);
      s.cylinder(slot, [x, shelf + tall * 0.7, b.backZ - 0.05], 0.015, 0.04, tall * 0.3, 8);
    }
  }
  /* The taps: a brass column on the bar with a row of black handles. */
  const tx = b.x0 + 3.2;
  s.box('brass', [tx, b.height + 0.04, b.z - 0.1], [1.1, 0.06, 0.12]);
  for (let i = 0; i < 4; i += 1) {
    const x = tx - 0.42 + i * 0.28;
    s.cylinder('brass', [x, b.height, b.z - 0.1], 0.03, 0.03, 0.38, 10);
    s.box('brass', [x, b.height + 0.34, b.z - 0.02], [0.04, 0.04, 0.14]);
    s.cylinder('black', [x, b.height + 0.38, b.z - 0.1], 0.02, 0.025, 0.2, 8);
  }
}

/** The old pool's lifebuoys hung on the long walls, red and white quarters. */
function lifebuoys(s: Structure<HallSlot>): void {
  for (const [x, z, turn] of [
    [-5, W - 0.06, 0],
    [5, W - 0.06, 0],
    [L - 0.06, 4.2, Math.PI / 2],
  ] as const) {
    for (let q = 0; q < 4; q += 1) {
      const ring = new TorusGeometry(0.34, 0.08, 8, 8, Math.PI / 2);
      ring.rotateZ((q * Math.PI) / 2);
      ring.rotateY(turn);
      ring.translate(x, 2.6, z);
      s.add(q % 2 === 0 ? 'buoyRed' : 'buoyWhite', ring);
    }
  }
}

/** By the door: the lit exit sign over it and the coat check beside it. */
function doorway(s: Structure<HallSlot>): void {
  const d = H.door;
  const x = -L + 0.08;
  s.box('exit', [x + 0.04, 2.75, d.z], [0.04, 0.24, 0.62]);
  s.box('black', [x + 0.02, 2.75, d.z], [0.04, 0.3, 0.7]);
  /* Two leaves, shut on the night: velvet over a kick plate, a round window and a long brass pull each. */
  const leaf = d.width / 2;
  const face = -L - 0.06;
  for (const side of [-1, 1]) {
    const z = d.z + side * (d.width / 4);
    s.box('black', [face - 0.03, DOOR_H / 2, z], [0.06, DOOR_H, leaf]);
    s.box('velvet', [face + 0.01, DOOR_H * 0.54, z], [0.04, DOOR_H * 0.72, leaf - 0.22]);
    s.box('brass', [face + 0.012, 0.2, z], [0.03, 0.3, leaf - 0.14]);
    for (const [slot, radius, out] of [
      ['brass', 0.21, 0.03],
      ['window', 0.17, 0.045],
    ] as const)
      s.add(
        slot,
        new CylinderGeometry(radius, radius, 0.03, 20)
          .rotateZ(Math.PI / 2)
          .translate(face + out, 1.72, z),
      );
    s.cylinder('brass', [face + 0.09, 0.8, d.z + side * 0.13], 0.02, 0.02, 0.62, 8);
  }
  /* The coat check: a counter, a rail of coats behind it and a lit band over the hatch. */
  const cz = d.z + d.width / 2 + 1.9;
  s.box('barFront', [x + 1.2, 0.55, cz], [0.6, 1.1, 2.2]);
  s.box('barTop', [x + 1.2, 1.12, cz], [0.7, 0.04, 2.3]);
  s.box('rail', [x + 0.4, 1.75, cz], [0.04, 0.04, 2.2]);
  for (let i = 0; i < 9; i += 1) {
    const slot: HallSlot = i % 3 === 0 ? 'velvet' : i % 3 === 1 ? 'black' : 'concrete';
    s.box(slot, [x + 0.4, 1.25, cz - 0.95 + i * 0.24], [0.42, 0.9, 0.16]);
  }
  s.box('stripe', [x + 1.5, 2.2, cz], [0.03, 0.05, 2.0]);
}

/** A neon wave on the east wall over the tower: the venue's own piece. */
function neon(s: Structure<HallSlot>): void {
  const x = L - 0.08;
  for (let i = 0; i < 12; i += 1) {
    const z = -3 + i * 0.5;
    const y = 4.6 + Math.sin(i * 0.9) * 0.35;
    const next = 4.6 + Math.sin((i + 1) * 0.9) * 0.35;
    if (i < 11)
      s.box(
        i % 2 === 0 ? 'stripe' : 'accent',
        [x, (y + next) / 2, z + 0.25],
        [0.04, Math.abs(next - y) + 0.05, 0.5],
      );
  }
}

/** The venue's mark over the back bar: three steps down into lit water. */
function mark(s: Structure<HallSlot>): void {
  const z = H.bar.backZ - 0.18;
  const y = 3.6;
  const x = (H.bar.x0 + H.bar.x1) / 2;
  const step = 0.36;
  for (let i = 0; i < 3; i += 1) {
    s.box('stripe', [x - 0.6 + i * step + step / 2, y - i * step * 0.6, z], [step, 0.05, 0.04]);
    s.box(
      'stripe',
      [x - 0.6 + (i + 1) * step, y - i * step * 0.6 - step * 0.3, z],
      [0.05, step * 0.6, 0.04],
    );
  }
  s.box('accent', [x, y - 1.35, z], [1.4, 0.06, 0.04]);
  s.box('accent', [x, y - 1.5, z], [1.4, 0.04, 0.04]);
}

export function buildHall(): Map<HallSlot, BufferGeometry> {
  const s = new Structure<HallSlot>();
  deckAndPool(s);
  walls(s);
  tower(s);
  bar(s);
  booths(s);
  bottles(s);
  lifebuoys(s);
  doorway(s);
  neon(s);
  mark(s);
  return s.build();
}
