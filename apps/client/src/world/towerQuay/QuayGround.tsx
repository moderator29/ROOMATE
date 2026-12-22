/**
 * Tower Quay's ground and what stands on it that is not a building or a
 * road: the blocks' paving, Meridian Square in granite with its clock, the
 * coffee kiosk and its tables, the quay walk with its wall, railing, lamp
 * columns, benches, mooring posts and the viewer, the river, and the far
 * bank. Merged per material: six draw calls for all of it.
 *
 * Seats and tables are cut for raccoons (`QUAY_SEAT`): a bench top is a
 * raccoon's knee from the ground, a café table its chest.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
} from 'three';
import { KERB, QUAY_PLAN, TOWER_QUAY_KIT } from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { signSheet, signUv } from '../kit/kitTextures.ts';
import { corridorHalf, quayBenches, QUAY_SEAT } from './quayPlan.ts';

const Q = QUAY_PLAN;
const Y = KERB.height;

type Key = 'granite' | 'paving' | 'asphalt' | 'trim' | 'glow' | 'water' | 'clock' | 'signs';
const KEYS: readonly Key[] = [
  'granite',
  'paving',
  'asphalt',
  'trim',
  'glow',
  'water',
  'clock',
  'signs',
];

const STONE = new Color('#d8d2c4');
const STONE_DARK = new Color('#a9a294');
const GRANITE = new Color('#cfcbc4');
const GRANITE_BAND = new Color('#8f8b86');
const METAL = new Color('#262b2e');
const BRONZE = new Color('#7a5a36');
const TIMBER = new Color('#9a744e');
const LEAF = new Color('#4f7d47');
const LEAF_DARK = new Color('#3f6a3d');
const LAMP = new Color(TOWER_QUAY_KIT.light.lamp);
const RED = new Color('#b8322a');
const WHITE = new Color('#f1eee6');
const KIOSK = new Color('#1f3a44');
const CREAM = new Color('#efe6d2');

/** A flat slab of ground between two corners, its top at the kerb's height. */
function slab(
  b: Batch,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  colour: Color,
): void {
  b.box(
    [(minX + maxX) / 2, Y / 2 - 0.2, (minZ + maxZ) / 2],
    [maxX - minX, Y + 0.4, maxZ - minZ],
    colour,
  );
}

/** A bench for raccoons: cast ends, three slats to sit on, two to lean on. */
function bench(b: Batch, x: number, z: number, facing: number): void {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const at = (lx: number, y: number, lz: number): [number, number, number] => [
    x + lx * cos + lz * sin,
    Y + y,
    z - lx * sin + lz * cos,
  ];
  const { top, depth, width } = QUAY_SEAT;
  for (const side of [-1, 1] as const) {
    b.box(at((side * (width - 0.08)) / 2, top / 2, 0), [0.06, top, depth], METAL, facing);
    b.box(
      at((side * (width - 0.08)) / 2, top + 0.2, -depth / 2 + 0.03),
      [0.06, 0.42, 0.05],
      METAL,
      facing,
    );
    b.box(
      at((side * (width - 0.08)) / 2, top + 0.12, 0.02),
      [0.05, 0.04, depth * 0.8],
      METAL,
      facing,
    );
  }
  for (let k = 0; k < 3; k++) {
    b.box(at(0, top - 0.015, -depth / 2 + 0.07 + k * 0.115), [width, 0.03, 0.095], TIMBER, facing);
  }
  for (let k = 0; k < 2; k++) {
    b.box(
      at(0, top + 0.17 + k * 0.14, -depth / 2 + 0.03),
      [width, 0.1, 0.03],
      TIMBER,
      facing,
      -0.12,
    );
  }
}

/** A lamp column with two lanterns: the quay's own, taller and cooler than the Row's. */
function lampColumn(trim: Batch, glow: Batch, x: number, z: number): void {
  trim.box([x, Y + 0.25, z], [0.34, 0.5, 0.34], METAL);
  trim.box([x, Y + 2.4, z], [0.12, 4.3, 0.12], METAL);
  trim.box([x, Y + 4.5, z], [1.5, 0.07, 0.07], METAL);
  for (const side of [-1, 1] as const) {
    trim.box([x + side * 0.72, Y + 4.36, z], [0.3, 0.06, 0.3], METAL);
    glow.box([x + side * 0.72, Y + 4.18, z], [0.24, 0.3, 0.24], LAMP);
    trim.box([x + side * 0.72, Y + 4.0, z], [0.2, 0.05, 0.2], METAL);
  }
}

/** A stone planter with a clipped hedge in it. */
function planter(b: Batch, x: number, z: number, w: number, d: number): void {
  b.box([x, Y + 0.24, z], [w, 0.48, d], STONE);
  b.box([x, Y + 0.5, z], [w + 0.08, 0.06, d + 0.08], STONE_DARK);
  b.box([x, Y + 0.78, z], [w - 0.24, 0.52, d - 0.24], hash2(x, z) > 0.5 ? LEAF : LEAF_DARK);
}

function build(): Record<Key, BufferGeometry | null> {
  const b = Object.fromEntries(KEYS.map((key) => [key, new Batch()])) as Record<Key, Batch>;
  const main = corridorHalf('main');
  const lane = corridorHalf('commercial');
  const north = Q.boulevardZ - main;
  const south = Q.boulevardZ + main;
  const far = 330;
  /* The blocks between the roads, out past the district's edge to the far towers. */
  const columns: (readonly [number, number])[] = [
    [-far, Q.plumbLaneX - lane],
    [Q.plumbLaneX + lane, Q.halyardStreetX - lane],
    [Q.halyardStreetX + lane, far],
  ];
  for (const [x0, x1] of columns) {
    slab(b.paving, x0, x1, Q.quay.fromZ, north, WHITE);
    slab(b.paving, x0, x1, south, 260, WHITE);
  }
  /* Under the roads and past their ends: one asphalt ground, so nothing shows through. */
  b.asphalt.box([0, -0.26, 113], [1600, 0.4, 294], new Color('#ffffff'));
  /* Where the walkable district ends: planters across the pavements, so the edge is seen. */
  for (const x of [Q.bounds.minX - 0.8, Q.bounds.maxX + 0.8]) {
    for (const z of [north + 2, south - 2]) planter(b.trim, x, z, 1, 3.4);
  }
  for (const laneX of [Q.plumbLaneX, Q.halyardStreetX]) {
    for (const side of [-1, 1] as const) {
      planter(b.trim, laneX + side * (lane - 1.8), Q.bounds.maxZ + 0.8, 3, 1);
    }
  }
  /* The way back to the Row: a finger post at the west end of the south pavement. */
  b.trim.box([-147.4, Y + 1.5, south - 0.9], [0.12, 3, 0.12], METAL);
  b.trim.box([-147.4, Y + 3.04, south - 0.9], [0.2, 0.08, 0.2], BRONZE);
  b.trim.box([-146.5, Y + 2.62, south - 0.9], [1.9, 0.36, 0.05], KIOSK);
  b.signs.quad([-146.5, Y + 2.62, south - 0.93], 1.8, 0.1125, Math.PI, signUv(1));
  b.signs.quad([-146.5, Y + 2.62, south - 0.87], 1.8, 0.1125, 0, signUv(1));
  /* The lanes stop short of the water: the quay walk runs unbroken across their ends. */
  slab(b.granite, -far, far, Q.quay.edgeZ, Q.quay.fromZ, GRANITE);
  for (const x of [Q.plumbLaneX, Q.halyardStreetX]) {
    slab(b.granite, x - lane, x + lane, Q.quay.fromZ, -30 + 0.02, GRANITE);
  }
  /* Meridian Square: granite laid over the block, a darker band round it and across it. */
  const p = Q.plaza;
  b.granite.box(
    [(p.minX + p.maxX) / 2, Y + 0.011, (p.minZ + p.maxZ) / 2],
    [p.maxX - p.minX, 0.02, p.maxZ - p.minZ],
    GRANITE,
  );
  for (const z of [p.minZ + 0.3, p.maxZ - 0.3]) {
    b.granite.box(
      [(p.minX + p.maxX) / 2, Y + 0.023, z],
      [p.maxX - p.minX, 0.006, 0.6],
      GRANITE_BAND,
    );
  }
  for (const x of [p.minX + 0.3, p.maxX - 0.3]) {
    b.granite.box(
      [x, Y + 0.023, (p.minZ + p.maxZ) / 2],
      [0.6, 0.006, p.maxZ - p.minZ],
      GRANITE_BAND,
    );
  }
  for (let x = p.minX + 11; x < p.maxX - 6; x += 11) {
    b.granite.box(
      [x, Y + 0.023, (p.minZ + p.maxZ) / 2],
      [0.3, 0.006, p.maxZ - p.minZ - 1.2],
      GRANITE_BAND,
    );
  }
  /* The clock: three steps, a stone pier, a bronze band, four faces under a pointed cap. */
  const c = Q.clock;
  for (let k = 0; k < 3; k++) {
    const side = 5.4 - k * 0.9;
    b.granite.box(
      [c.x, Y + 0.08 + k * 0.16, c.z],
      [side, 0.16, side],
      k % 2 === 0 ? GRANITE : STONE,
    );
  }
  b.trim.box([c.x, Y + 0.48 + 0.5, c.z], [1.7, 1, 1.7], STONE);
  b.trim.box([c.x, Y + 1.52, c.z], [1.86, 0.1, 1.86], STONE_DARK);
  b.trim.box([c.x, Y + 1.57 + (c.height - 4.4) / 2, c.z], [1.25, c.height - 4.4, 1.25], STONE);
  for (const corner of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    b.trim.box(
      [c.x + corner[0] * 0.64, Y + 1.57 + (c.height - 4.4) / 2, c.z + corner[1] * 0.64],
      [0.14, c.height - 4.4, 0.14],
      STONE_DARK,
    );
  }
  const head = Y + c.height - 2.7;
  b.trim.box([c.x, head - 0.1, c.z], [1.7, 0.2, 1.7], BRONZE);
  b.trim.box([c.x, head + 1, c.z], [2, 2, 2], STONE);
  b.trim.box([c.x, head + 2.08, c.z], [2.3, 0.16, 2.3], BRONZE);
  for (let k = 0; k < 4; k++) {
    const turn = (k * Math.PI) / 2;
    b.clock.quad(
      [c.x + Math.sin(turn) * 1.012, head + 1, c.z + Math.cos(turn) * 1.012],
      1.66,
      1.66,
      turn,
    );
  }
  const cap = new ConeGeometry(1.62, 1.9, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.translate(c.x, head + 2.16 + 0.95, c.z);
  b.trim.add(cap, BRONZE);
  b.trim.box([c.x, head + 4.3, c.z], [0.08, 0.7, 0.08], METAL);
  /* Planters round the square, with gaps to walk through, and bollards on the boulevard side. */
  for (let x = p.minX + 4; x < p.maxX - 3; x += 8.5) {
    planter(b.trim, x, p.minZ + 1.6, 4.6, 1.2);
    if (Math.abs(x - c.x) > 9) planter(b.trim, x, p.maxZ - 1.5, 4.6, 1.2);
  }
  for (let x = p.minX + 1; x <= p.maxX - 1; x += TOWER_QUAY_KIT.furniture.bollardEvery) {
    b.trim.box([x, Y + 0.36, north - 0.35], [0.16, 0.72, 0.16], METAL);
    b.trim.box([x, Y + 0.62, north - 0.35], [0.18, 0.05, 0.18], STONE);
  }
  /* Ledger Coffee: a kiosk with a canopy, a counter a raccoon can see over, and its board. */
  const k = Q.kiosk;
  /* Open to the square: a back wall, two cheeks and a floor, so the keeper stands inside it. */
  b.trim.box([k.x, Y + 1.3, k.z + 2.2], [4, 2.6, 0.14], KIOSK);
  for (const side of [-1, 1] as const) {
    b.trim.box([k.x + side * 1.93, Y + 1.3, k.z + 1.2], [0.14, 2.6, 2.1], KIOSK);
  }
  b.trim.box([k.x, Y + 0.03, k.z + 1.2], [4, 0.06, 2.2], STONE_DARK);
  /* The back wall: the lit board, a shelf of cups and tins, the machine. */
  for (let n = 0; n < 9; n++) {
    const jar = n % 3 === 0 ? CREAM : n % 3 === 1 ? BRONZE : WHITE;
    b.trim.box([k.x - 1.5 + n * 0.37, Y + 1.12, k.z + 2.02], [0.16, 0.22, 0.14], jar);
  }
  b.trim.box([k.x, Y + 1.0, k.z + 2.0], [3.6, 0.04, 0.3], TIMBER);
  b.trim.box([k.x + 1.2, Y + 0.5, k.z + 1.9], [1, 1, 0.5], METAL);
  b.trim.box([k.x, Y + 2.68, k.z + 0.7], [4.7, 0.12, 3.6], METAL);
  b.trim.box([k.x, Y + 2.56, k.z - 1.06], [4.7, 0.24, 0.06], KIOSK);
  b.signs.quad([k.x, Y + 2.56, k.z - 1.095], 3.6, 0.225, Math.PI, signUv(0));
  b.glow.box([k.x, Y + 2.6, k.z - 0.3], [3.6, 0.02, 0.5], LAMP);
  b.trim.box([k.x, Y + 0.39, k.z + 0.02], [3.7, 0.78, 0.42], KIOSK.clone().multiplyScalar(1.25));
  b.trim.box([k.x, Y + 0.8, k.z - 0.04], [3.86, 0.05, 0.6], TIMBER);
  b.trim.box([k.x - 1.2, Y + 1.02, k.z + 0.02], [0.5, 0.4, 0.36], METAL);
  b.trim.box([k.x + 0.2, Y + 0.9, k.z - 0.05], [0.7, 0.16, 0.3], CREAM);
  b.glow.box([k.x, Y + 1.86, k.z + 2.12], [3.3, 0.8, 0.02], new Color('#ffdfae'));
  for (let n = 0; n < 3; n++) {
    b.trim.box([k.x - 1.1 + n * 1.1, Y + 1.86, k.z + 2.1], [0.9, 0.62, 0.02], KIOSK);
    for (let row = 0; row < 4; row++) {
      b.trim.box(
        [k.x - 1.1 + n * 1.1, Y + 2.06 - row * 0.13, k.z + 2.085],
        [0.66 - (row % 2) * 0.16, 0.035, 0.01],
        CREAM,
      );
    }
  }
  b.trim.box([k.x + 2.6, Y + 0.55, k.z - 0.9], [0.62, 1.1, 0.05], METAL, 0.2, -0.16);
  b.trim.box([k.x + 2.6, Y + 0.62, k.z - 0.93], [0.5, 0.8, 0.02], CREAM, 0.2, -0.16);
  /* Tables and stools on the square beside it. */
  for (const [dx, dz] of [
    [-4.4, -1.2],
    [-6.6, 0.6],
    [-4.2, 1.9],
  ] as const) {
    const top = new CylinderGeometry(0.36, 0.36, 0.04, 14);
    top.translate(k.x + dx, Y + 0.52, k.z + dz);
    b.trim.add(top, CREAM);
    b.trim.box([k.x + dx, Y + 0.26, k.z + dz], [0.06, 0.5, 0.06], METAL);
    b.trim.box([k.x + dx, Y + 0.02, k.z + dz], [0.34, 0.03, 0.34], METAL);
    for (const turn of [0.4, 2.5, 4.6]) {
      const sx = k.x + dx + Math.sin(turn) * 0.62;
      const sz = k.z + dz + Math.cos(turn) * 0.62;
      const seat = new CylinderGeometry(0.17, 0.17, 0.04, 12);
      seat.translate(sx, Y + QUAY_SEAT.top - 0.02, sz);
      b.trim.add(seat, TIMBER);
      b.trim.box(
        [sx, Y + (QUAY_SEAT.top - 0.04) / 2, sz],
        [0.05, QUAY_SEAT.top - 0.04, 0.05],
        METAL,
      );
    }
  }
  /* The quay's edge: a stone wall down to the water, a coping, a railing. */
  const edge = Q.quay.edgeZ;
  b.granite.box(
    [0, Y - Q.quay.wallDrop / 2 - 0.2, edge - 0.25],
    [far * 2, Q.quay.wallDrop + 0.4, 0.5],
    STONE_DARK,
  );
  b.granite.box([0, Y + 0.06, edge + 0.3], [far * 2, 0.12, 0.7], STONE);
  for (let x = -far; x <= far; x += 2) {
    b.trim.box([x, Y + 0.56, edge + 0.3], [0.06, 0.9, 0.06], METAL);
  }
  for (const y of [0.36, 0.7, 1.0]) {
    b.trim.box(
      [0, Y + y, edge + 0.3],
      [far * 2, y === 1.0 ? 0.07 : 0.035, y === 1.0 ? 0.09 : 0.035],
      METAL,
    );
  }
  /* Mooring posts, a life ring every third, lamp columns between the benches. */
  for (let x = -150; x <= 150; x += 15) {
    b.trim.box([x + 4, Y + 0.24, edge + 1.25], [0.34, 0.48, 0.34], METAL);
    b.trim.box([x + 4, Y + 0.5, edge + 1.25], [0.46, 0.08, 0.46], METAL);
    if (Math.round(x / 15) % 3 === 0) {
      b.trim.box([x - 3, Y + 0.7, edge + 0.72], [0.1, 1.4, 0.1], WHITE);
      b.trim.box([x - 3, Y + 1.12, edge + 0.82], [0.5, 0.5, 0.1], RED);
      b.trim.box([x - 3, Y + 1.12, edge + 0.84], [0.26, 0.26, 0.1], WHITE);
    }
  }
  for (let x = -149.5; x <= 150; x += 23) lampColumn(b.trim, b.glow, x, edge + 2.2);
  for (const lamp of [
    [p.minX + 6, p.minZ + 5],
    [p.maxX - 6, p.minZ + 5],
    [p.minX + 6, p.maxZ - 5],
    [p.maxX - 16, p.maxZ - 12],
  ] as const) {
    lampColumn(b.trim, b.glow, lamp[0], lamp[1]);
  }
  for (const seat of quayBenches()) bench(b.trim, seat.x, seat.z, seat.facing);
  /* Planters with hedges on the warehouses' terrace, and one long bed against the wall. */
  for (let x = -146; x <= 146; x += 13) {
    if (Math.abs(x - Q.plumbLaneX) < 11 || Math.abs(x - Q.halyardStreetX) < 11) continue;
    if (x < Q.plaza.maxX + 4) continue;
    planter(b.trim, x, Q.quay.fromZ - 1.9, 3.2, 0.9);
  }
  /* The viewer: a post, a yoke and the glasses, pointed over the river. */
  b.trim.box([8, Y + 0.5, edge + 1.6], [0.14, 1, 0.14], METAL);
  b.trim.box([8, Y + 1.02, edge + 1.6], [0.4, 0.08, 0.2], METAL);
  b.trim.box([8, Y + 1.16, edge + 1.5], [0.34, 0.2, 0.5], new Color('#7b8a92'), 0, 0.12);
  /* The river, the far wall and the land beyond it for the far towers to stand on. */
  b.water.box(
    [0, Y - Q.quay.wallDrop + 0.2, (edge + Q.river.toZ) / 2],
    [1600, 0.1, edge - Q.river.toZ],
  );
  b.granite.box([0, Y - 0.9, Q.river.toZ - 0.3], [1600, 2.6, 0.6], STONE_DARK);
  b.paving.box([0, Y - 0.2, Q.river.toZ - 260], [1600, 0.4, 520], WHITE);
  for (let x = -640; x <= 640; x += 9) {
    const h = 4 + hash2(x, 3.3) * 5;
    b.trim.box(
      [x, Y + h / 2, Q.river.toZ - 6 - hash2(x, 8.1) * 5],
      [6.5 + hash2(x, 1.2) * 4, h, 5],
      x % 2 === 0 ? LEAF : LEAF_DARK,
    );
  }
  return Object.fromEntries(KEYS.map((key) => [key, b[key].build()])) as Record<
    Key,
    BufferGeometry | null
  >;
}

/** The clock's face, painted with its hands at a given minute of the day. */
function paintClock(g: CanvasRenderingContext2D, minuteOfDay: number): void {
  const s = 256;
  g.fillStyle = '#f3ecd9';
  g.fillRect(0, 0, s, s);
  g.strokeStyle = '#5c4326';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#2c2620';
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const long = k % 3 === 0;
    g.save();
    g.translate(s / 2 + Math.sin(a) * 92, s / 2 - Math.cos(a) * 92);
    g.rotate(a);
    g.fillRect(long ? -4 : -2, -9, long ? 8 : 4, long ? 22 : 14);
    g.restore();
  }
  const hand = (turn: number, length: number, width: number): void => {
    g.save();
    g.translate(s / 2, s / 2);
    g.rotate(turn);
    g.fillRect(-width / 2, -length, width, length + 12);
    g.restore();
  };
  hand(((minuteOfDay / 60) % 12) * (Math.PI / 6), 58, 9);
  hand((minuteOfDay % 60) * (Math.PI / 30), 86, 6);
  g.beginPath();
  g.arc(s / 2, s / 2, 8, 0, Math.PI * 2);
  g.fill();
}

export interface QuayGroundProps {
  /** How far up the night is, 0 to 1. */
  readonly night: number;
  /** The minute of the day, read each frame: the clock keeps the game's time. */
  readonly minuteRef: { readonly current: number };
  readonly shadows: boolean;
}

export function QuayGround({ night, minuteRef, shadows }: QuayGroundProps): React.JSX.Element {
  const geometries = useMemo(build, []);
  const face = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    if (g === null) return null;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { g, texture };
  }, []);
  const shown = useRef(-1);
  useFrame(() => {
    const minute = Math.floor(minuteRef.current);
    if (face === null || minute === shown.current) return;
    shown.current = minute;
    paintClock(face.g, minute);
    face.texture.needsUpdate = true;
  });
  const materials = useMemo(
    (): Record<Key, Material> => ({
      granite: surfaceMaterial('granite', { vertexColors: true, macro: 0.4, roughness: 1.15 }),
      paving: surfaceMaterial('pavement', {
        vertexColors: true,
        tint: TOWER_QUAY_KIT.ground.pavement,
        macro: 0.45,
      }),
      asphalt: surfaceMaterial('asphalt', {
        vertexColors: true,
        tint: TOWER_QUAY_KIT.ground.road,
      }),
      trim: new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 }),
      glow: new MeshBasicMaterial({ vertexColors: true }),
      water: new MeshStandardMaterial({
        color: new Color(Q.river.colour),
        roughness: 0.14,
        metalness: 0.35,
      }),
      signs: new MeshStandardMaterial({
        map: signSheet([
          {
            name: 'Ledger Coffee',
            ground: '#1f3a44',
            ink: '#f1e3bd',
            style: TOWER_QUAY_KIT.signage.style,
          },
        ]),
        roughness: 0.6,
      }),
      clock: new MeshStandardMaterial({
        map: face?.texture ?? null,
        emissiveMap: face?.texture ?? null,
        emissive: new Color('#ffe9c0'),
        roughness: 0.5,
      }),
    }),
    [face],
  );
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry?.dispose();
    },
    [geometries],
  );
  useEffect(
    () => () => {
      face?.texture.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
    [materials, face],
  );
  const lit = Math.min(1, Math.max(0, night));
  (materials.glow as MeshBasicMaterial).color.setScalar(0.6 + lit * 1.7);
  (materials.clock as MeshStandardMaterial).emissiveIntensity = lit * 0.9;
  return (
    <group name="quay-ground">
      {KEYS.map((key) => {
        const geometry = geometries[key];
        if (geometry === null) return null;
        const solid = key === 'trim' || key === 'granite';
        return (
          <mesh
            key={key}
            geometry={geometry}
            material={materials[key]}
            castShadow={shadows && key === 'trim'}
            receiveShadow={shadows && (solid || key === 'paving' || key === 'asphalt')}
          />
        );
      })}
    </group>
  );
}
