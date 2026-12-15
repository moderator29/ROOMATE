/**
 * Stillwater Lodge (ref 06): the lawn running down to a still lake, a
 * timber deck with the pool in it, loungers in rows with cream umbrellas
 * and side tables, planted beds and pale boulders at the deck's edge,
 * curving paths, a timber jetty, and the lodge on the shore — a long glass
 * block over a low glass wing whose roof is a terrace with planters,
 * umbrellas and a glass balustrade.
 *
 * Merged per material (`../districts/batch.ts`); the pool is the pool kit's
 * (`../recs/PoolView.tsx`).
 */

import { useEffect, useMemo } from 'react';
import {
  Color,
  ConeGeometry,
  DoubleSide,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from 'three';
import { LAKE_RESORT, poolFromRect } from '@roomate/content';
import { poolFootprint } from '@roomate/sim';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { interiorTexture } from '../districts/facadeTextures.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { PoolView } from '../recs/PoolView.tsx';

const R = LAKE_RESORT;
const D = R.deck;
const LO = R.lodge;
const DECK_TOP = D.height;
export const TERRACE_TOP = LO.wingHeight + 0.3;

export const RESORT_POOL = poolFromRect(
  'stillwater-pool',
  { x: R.pool.x, z: R.pool.z, width: R.pool.width, depth: R.pool.depth },
  R.pool.deep,
  { level: DECK_TOP, loungers: 0 },
);

type Key =
  | 'lawn'
  | 'bank'
  | 'deck'
  | 'paving'
  | 'concrete'
  | 'timber'
  | 'cushions'
  | 'canvas'
  | 'steel'
  | 'glass'
  | 'roomsLit'
  | 'roomsDark'
  | 'soffit'
  | 'boulders'
  | 'soil';

const KEYS: readonly Key[] = [
  'lawn',
  'bank',
  'deck',
  'paving',
  'concrete',
  'timber',
  'cushions',
  'canvas',
  'steel',
  'glass',
  'roomsLit',
  'roomsDark',
  'soffit',
  'boulders',
  'soil',
];

type Batches = Record<Key, Batch>;

/** A lounger at `x, z` on a floor at `y`, head toward `facing` (+1 toward +z). */
function lounger(b: Batches, x: number, y: number, z: number, facing: 1 | -1): void {
  b.timber.box([x, y + 0.2, z], [0.68, 0.06, 1.95]);
  for (const dz of [-0.85, 0.85]) {
    for (const dx of [-0.28, 0.28]) b.timber.box([x + dx, y + 0.1, z + dz], [0.06, 0.2, 0.06]);
  }
  b.cushions.box([x, y + 0.28, z - facing * 0.25], [0.62, 0.08, 1.35]);
  b.cushions.box([x, y + 0.5, z + facing * 0.72], [0.62, 0.08, 0.62], undefined, 0, -facing * 0.9);
}

function umbrella(b: Batches, x: number, y: number, z: number): void {
  b.steel.add(
    new CylinderGeometry(0.035, 0.035, 2.5, 8).translate(x, y + 1.25, z),
    new Color('#d9d4c8'),
  );
  b.canvas.add(new ConeGeometry(1.5, 0.55, 10, 1, true).translate(x, y + 2.55, z));
  b.canvas.add(new CylinderGeometry(1.5, 1.5, 0.14, 10, 1, true).translate(x, y + 2.22, z));
  b.steel.add(
    new CylinderGeometry(0.3, 0.34, 0.12, 12).translate(x, y + 0.06, z),
    new Color('#5b5d60'),
  );
}

function sideTable(b: Batches, x: number, y: number, z: number): void {
  b.timber.add(new CylinderGeometry(0.26, 0.26, 0.04, 14).translate(x, y + 0.48, z));
  b.timber.add(new CylinderGeometry(0.04, 0.06, 0.46, 8).translate(x, y + 0.24, z));
}

/** A strip of path along a curve through `points`, `width` across, at `y`. */
function path(b: Batch, points: readonly [number, number][], width: number, y: number): void {
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const e = points[i + 1];
    if (a === undefined || e === undefined) continue;
    const dx = e[0] - a[0];
    const dz = e[1] - a[1];
    const len = Math.hypot(dx, dz);
    b.box(
      [(a[0] + e[0]) / 2, y, (a[1] + e[1]) / 2],
      [width, 0.1, len + width * 0.6],
      undefined,
      Math.atan2(dx, dz),
    );
  }
}

function curve(
  from: [number, number],
  via: [number, number],
  to: [number, number],
  steps: number,
): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [
      u * u * from[0] + 2 * u * t * via[0] + t * t * to[0],
      u * u * from[1] + 2 * u * t * via[1] + t * t * to[1],
    ];
  });
}

/** A slab from `y0` to `y1` over a rectangle, leaving the pool's hole open. */
function around(
  b: Batch,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
): void {
  const hole = poolFootprint(RESORT_POOL);
  const y = (y0 + y1) / 2;
  const h = y1 - y0;
  const slab = (ax: number, bx: number, az: number, bz: number): void => {
    if (bx - ax > 0.01 && bz - az > 0.01)
      b.box([(ax + bx) / 2, y, (az + bz) / 2], [bx - ax, h, bz - az]);
  };
  slab(x0, x1, z0, hole.minZ);
  slab(x0, x1, hole.maxZ, z1);
  slab(x0, hole.minX, hole.minZ, hole.maxZ);
  slab(hole.maxX, x1, hole.minZ, hole.maxZ);
}

function ground(b: Batches): void {
  const shore = R.lake.shoreZ;
  around(b.lawn, -1600, 1600, shore + 1.5, 900, -0.4, 0);
  /* The bank shelving into the water. */
  b.bank.box(
    [0, (R.lake.level - 0.6) / 2 - 0.1, shore + 0.2],
    [3200, 0.6, 4.6],
    undefined,
    0,
    -0.16,
  );
  /* The deck, its edge and fascia. */
  around(b.deck, D.x0, D.x1, D.z0, D.z1, 0, DECK_TOP);
  /* Paths: from the lawn to the deck, along the shore, and up to the lodge. */
  path(b.paving, curve([-140, 90], [-70, 50], [D.x0 + 2, D.z1 - 4], 18), 2.6, 0.03);
  path(
    b.paving,
    curve([-300, shore + 3.5], [-100, shore + 2], [LO.x0 - 2, shore + 4], 24),
    2.2,
    0.03,
  );
  path(
    b.paving,
    curve([D.x1 - 2, D.z0 + 6], [D.x1 + 8, D.z0 - 4], [LO.x0 + 10, LO.front + LO.wing + 2], 12),
    3.0,
    0.03,
  );
  path(b.paving, curve([D.x1 - 1, D.z1 - 3], [70, 30], [130, -10], 20), 2.4, 0.03);
  /* A stepped arc of seats on the slope east of the deck. */
  for (let step = 0; step < 4; step++) {
    const radius = 34 + step * 1.6;
    const pts = Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = -0.2 + (i / 12) * 1.3;
      return [D.x1 + 6 + Math.cos(a) * radius * 0.6, D.z1 - 18 + Math.sin(a) * radius * 0.6];
    });
    path(b.concrete, pts, 1.5, 0.15 + step * 0.32);
  }
  /* The jetty. */
  const jx = -70;
  b.timber.box([jx, 0.1, R.lake.shoreZ - 14], [2.6, 0.14, 30]);
  for (let z = R.lake.shoreZ - 1; z > R.lake.shoreZ - 29; z -= 3) {
    for (const s of [-1, 1]) b.timber.box([jx + s * 1.2, -0.6, z], [0.2, 1.6, 0.2]);
  }
}

function deckDressing(b: Batches): void {
  for (const row of R.loungerRows) {
    let pair = 0;
    for (let x = row.from; x <= row.to; x += row.every) {
      const facing: 1 | -1 = row.z < R.pool.z ? 1 : -1;
      lounger(b, x, DECK_TOP, row.z, facing);
      if (pair % 2 === 1) {
        umbrella(b, x - row.every / 2, DECK_TOP, row.z + facing * 0.9);
        sideTable(b, x - row.every / 2, DECK_TOP, row.z - facing * 0.4);
      }
      pair++;
    }
  }
  /* Planted beds and boulders along the deck's lawn edges. */
  for (let x = D.x0 + 3; x < D.x1 - 2; x += 5.5) {
    b.soil.box([x, DECK_TOP + 0.15, D.z1 - 1.1], [4.6, 0.3, 1.6]);
  }
  for (let i = 0; i < 26; i++) {
    const r = hash2(i, 1.3);
    const onLeft = i % 2 === 0;
    const x = onLeft ? D.x0 - 1.5 - r * 3 : D.x0 + (i / 26) * (D.x1 - D.x0);
    const z = onLeft ? D.z0 + (i / 26) * (D.z1 - D.z0) : D.z1 + 1.4 + r * 2;
    const size = 0.5 + hash2(i, 2.2) * 0.8;
    const rock = new IcosahedronGeometry(size, 1);
    rock.scale(1.3, 0.7, 1);
    rock.rotateY(r * 6);
    rock.translate(x, size * 0.25, z);
    b.boulders.add(rock, new Color().setHSL(0.1, 0.04, 0.56 + r * 0.1));
  }
}

function lodge(b: Batches): void {
  const w = LO.x1 - LO.x0;
  const cx = (LO.x0 + LO.x1) / 2;
  const blockFront = LO.front;
  const blockDepth = LO.front - LO.back;
  const height = LO.storeys * LO.storey;
  const blockZ = (LO.front + LO.back) / 2;
  /* The block: slabs at every floor, a glass wall between, columns behind it. */
  b.concrete.box([cx, height / 2, blockZ - 0.6], [w - 1, height, blockDepth - 1.6]);
  for (let f = 0; f <= LO.storeys; f++) {
    const y = f * LO.storey;
    b.concrete.box([cx, y + 0.18, blockZ], [w + 0.8, 0.36, blockDepth + 0.8]);
    if (f > 0) b.soffit.box([cx, y - 0.02, blockFront + 0.1], [w + 0.6, 0.04, 0.6]);
  }
  b.concrete.box([cx, height + 0.75, blockFront + 0.3], [w + 0.8, 0.8, 0.25]);
  for (let f = 0; f < LO.storeys; f++) {
    const y0 = f * LO.storey + 0.36;
    const h = LO.storey - 0.36;
    for (let x = LO.x0 + 1; x < LO.x1 - 1; x += 2.4) {
      const key = f * 131 + Math.round(x);
      const lit = hash2(key, 4.1) > 0.45;
      const variant = Math.floor(hash2(key, 2.3) * 4);
      (lit ? b.roomsLit : b.roomsDark).quad([x + 1.2, y0 + h / 2, blockFront - 0.25], 2.3, h, 0, [
        variant / 4,
        0,
        (variant + 1) / 4,
        1,
      ]);
      b.glass.quad([x + 1.2, y0 + h / 2, blockFront - 0.2], 2.3, h, 0);
      b.steel.box([x, y0 + h / 2, blockFront - 0.15], [0.07, h, 0.12], new Color('#3a3c3f'));
    }
  }
  /* The low wing in front, glass all round, its roof the terrace. */
  const wingZ = blockFront + LO.wing / 2;
  const wingFront = blockFront + LO.wing;
  b.concrete.box([cx, LO.wingHeight + 0.15, wingZ], [w - 6, 0.3, LO.wing + 0.6]);
  b.soffit.box([cx, LO.wingHeight - 0.03, wingFront + 0.1], [w - 6, 0.06, 0.8]);
  for (let x = LO.x0 + 4; x < LO.x1 - 4; x += 2.0) {
    const key = 900 + Math.round(x);
    b.roomsLit.quad([x + 1, LO.wingHeight / 2, wingFront - 0.25], 1.95, LO.wingHeight - 0.2, 0, [
      Math.floor(hash2(key, 1) * 4) / 4,
      0,
      (Math.floor(hash2(key, 1) * 4) + 1) / 4,
      1,
    ]);
    b.glass.quad([x + 1, LO.wingHeight / 2, wingFront - 0.2], 1.95, LO.wingHeight - 0.2, 0);
    b.steel.box(
      [x, LO.wingHeight / 2, wingFront - 0.15],
      [0.06, LO.wingHeight, 0.1],
      new Color('#3a3c3f'),
    );
  }
  b.concrete.box([cx, LO.wingHeight / 2, wingZ - 0.4], [w - 6.4, LO.wingHeight, LO.wing - 1.4]);
  /* The terrace: deck, planters along the edge, a glass balustrade, umbrellas and loungers. */
  b.deck.box([cx, LO.wingHeight + 0.32, wingZ], [w - 6.6, 0.04, LO.wing]);
  b.glass.box([cx, TERRACE_TOP + 0.55, wingFront + 0.2], [w - 6, 1.1, 0.03]);
  for (let x = LO.x0 + 5; x < LO.x1 - 5; x += 6) {
    b.soil.box([x, TERRACE_TOP + 0.25, wingFront - 0.7], [4.4, 0.5, 0.9]);
  }
  for (let x = LO.x0 + 9; x < LO.x1 - 8; x += 8) {
    umbrella(b, x, TERRACE_TOP, wingZ + 1);
    lounger(b, x - 1.6, TERRACE_TOP, wingZ + 0.5, 1);
    lounger(b, x + 1.6, TERRACE_TOP, wingZ + 0.5, 1);
  }
  /* The roof's plant screen. */
  b.timber.box([cx + w * 0.2, height + 1.6, blockZ], [w * 0.3, 2.2, blockDepth * 0.5]);
}

function build(): [Key, BufferGeometry | null][] {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Batches;
  ground(b);
  deckDressing(b);
  lodge(b);
  return KEYS.map((k) => [k, b[k].build()]);
}

function materials(night: boolean): Record<Key, Material> {
  const rooms = interiorTexture();
  const room = (lit: boolean): MeshStandardMaterial =>
    new MeshStandardMaterial({
      map: rooms,
      roughness: 0.9,
      emissive: new Color(lit ? '#ffd29a' : '#000000'),
      emissiveMap: rooms,
      emissiveIntensity: lit ? (night ? 1.5 : 0.5) : 0,
    });
  return {
    lawn: surfaceMaterial('grass', { tint: '#86ab62', scale: 1.4, macro: 0.2 }),
    bank: surfaceMaterial('grass', { tint: '#8c9a6c', scale: 1.2 }),
    deck: surfaceMaterial('deck', { tint: '#c4a88c', scale: 0.9, macro: 0.3 }),
    paving: surfaceMaterial('pavement', { tint: '#d9d3c7', scale: 0.8 }),
    concrete: surfaceMaterial('concrete', { tint: '#dcd6cb', scale: 0.7, macro: 0.3 }),
    timber: surfaceMaterial('deck', { tint: '#b98a5e', scale: 0.35 }),
    cushions: new MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.9 }),
    canvas: new MeshStandardMaterial({ color: '#ebe4d3', roughness: 0.85, side: DoubleSide }),
    steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }),
    glass: new MeshStandardMaterial({
      color: '#4f6670',
      roughness: 0.03,
      metalness: 0.2,
      transparent: true,
      opacity: night ? 0.2 : 0.45,
      envMapIntensity: 1.4,
    }),
    roomsLit: room(true),
    roomsDark: room(false),
    soffit: surfaceMaterial('deck', { tint: '#c28a55', scale: 0.5 }),
    boulders: new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }),
    soil: surfaceMaterial('concrete', { tint: '#5a4636', scale: 0.4 }),
  };
}

export function Resort({ night }: { readonly night: boolean }): React.JSX.Element {
  const built = useMemo(build, []);
  const m = useMemo(() => materials(night), [night]);
  useEffect(
    () => () => {
      for (const [, g] of built) g?.dispose();
    },
    [built],
  );
  useEffect(
    () => () => {
      for (const mat of Object.values(m)) mat.dispose();
    },
    [m],
  );
  const casts = new Set<Key>([
    'concrete',
    'timber',
    'cushions',
    'canvas',
    'steel',
    'boulders',
    'soil',
  ]);
  return (
    <group name="stillwater-resort">
      {built.map(([key, g]) =>
        g === null ? null : (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            castShadow={casts.has(key)}
            receiveShadow
          />
        ),
      )}
      <PoolView pool={RESORT_POOL} night={night ? 1 : 0} />
    </group>
  );
}
