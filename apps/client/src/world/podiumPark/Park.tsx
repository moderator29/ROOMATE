/**
 * Terrace Gardens (ref 03), built to read from above: the podium with its
 * pool, sunbeds in rows under yellow umbrellas, a pergola and a dark
 * pavilion; planters spilling over a glass balustrade; columns under the
 * cantilevered end; the broad stair of timber seats falling to the park;
 * sinuous paths; fire-pit circles ringed with chairs; benches; and the
 * office towers standing round it in their curtain walls.
 */

import { useEffect, useMemo } from 'react';
import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  DoubleSide,
  type BufferGeometry,
  type Material,
} from 'three';
import { PODIUM_PARK, REST, poolFromRect } from '@roomate/content';
import { poolFootprint } from '@roomate/sim';
import { Batch } from '../districts/batch.ts';
import { curtainWallTexture } from '../districts/facadeTextures.ts';
import { hash2 } from '../districts/noise.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { PoolView } from '../recs/PoolView.tsx';

const P = PODIUM_PARK;
const PD = P.podium;
const S = P.steps;
export const DECK_Y = PD.height;

export const PARK_POOL = poolFromRect(
  'terrace-pool',
  { x: P.pool.x, z: P.pool.z, width: P.pool.width, depth: P.pool.depth },
  P.pool.deep,
  { level: DECK_Y, loungers: 0 },
);

type Key =
  | 'ground'
  | 'paths'
  | 'podium'
  | 'deck'
  | 'treads'
  | 'glass'
  | 'steel'
  | 'cushions'
  | 'umbrellas'
  | 'timber'
  | 'dark'
  | 'soil'
  | 'chairs'
  | 'fire'
  | 'towers'
  | 'towerTops'
  | 'beds';

const KEYS: readonly Key[] = [
  'ground',
  'paths',
  'podium',
  'deck',
  'treads',
  'glass',
  'steel',
  'cushions',
  'umbrellas',
  'timber',
  'dark',
  'soil',
  'chairs',
  'fire',
  'towers',
  'towerTops',
  'beds',
];

type Batches = Record<Key, Batch>;

function strip(b: Batch, points: readonly [number, number][], width: number, y: number): void {
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i];
    const e = points[i + 1];
    if (a === undefined || e === undefined) continue;
    const dx = e[0] - a[0];
    const dz = e[1] - a[1];
    b.box(
      [(a[0] + e[0]) / 2, y, (a[1] + e[1]) / 2],
      [width, 0.1, Math.hypot(dx, dz) + width * 0.5],
      undefined,
      Math.atan2(dx, dz),
    );
  }
}

/** A sinuous path: a sine wave laid along a line from `a` to `e`. */
function sinuous(
  a: [number, number],
  e: [number, number],
  amplitude: number,
  waves: number,
): [number, number][] {
  const dx = e[0] - a[0];
  const dz = e[1] - a[1];
  const len = Math.hypot(dx, dz);
  const nx = -dz / len;
  const nz = dx / len;
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const off = Math.sin(t * Math.PI * waves) * amplitude;
    return [a[0] + dx * t + nx * off, a[1] + dz * t + nz * off];
  });
}

function podium(b: Batches): void {
  const hole = poolFootprint(PARK_POOL);
  const top = DECK_Y;
  /* The podium mass, with the cantilevered west end on columns. */
  b.podium.box(
    [(PD.x0 + 6 + PD.x1) / 2, top / 2 - 0.2, (PD.z0 + PD.z1) / 2],
    [PD.x1 - PD.x0 - 6, top - 0.4, PD.z1 - PD.z0],
  );
  b.podium.box([PD.x0 + 3, top - 0.6, (PD.z0 + PD.z1) / 2], [6, 0.8, PD.z1 - PD.z0]);
  for (let z = PD.z0 + 3; z < PD.z1; z += 7)
    b.podium.box([PD.x0 + 3, (top - 1) / 2, z], [0.7, top - 1, 0.7]);
  /* The deck round the pool's hole. */
  const slab = (x0: number, x1: number, z0: number, z1: number): void => {
    if (x1 - x0 > 0.01 && z1 - z0 > 0.01)
      b.deck.box([(x0 + x1) / 2, top - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0]);
  };
  slab(PD.x0, PD.x1, PD.z0, hole.minZ);
  slab(PD.x0, PD.x1, hole.maxZ, PD.z1);
  slab(PD.x0, hole.minX, hole.minZ, hole.maxZ);
  slab(hole.maxX, PD.x1, hole.minZ, hole.maxZ);
  /* Planters along three edges, spilling over a glass balustrade. */
  for (const [x, z, w, d] of [
    [(PD.x0 + PD.x1) / 2, PD.z0 + 0.9, PD.x1 - PD.x0, 1.6],
    [PD.x0 + 0.9, (PD.z0 + PD.z1) / 2, 1.6, PD.z1 - PD.z0],
    [PD.x1 - 0.9, (PD.z0 + PD.z1) / 2, 1.6, PD.z1 - PD.z0],
  ] as const) {
    b.soil.box([x, top + 0.3, z], [w, 0.6, d]);
  }
  b.glass.box([(PD.x0 + PD.x1) / 2, top + 0.55, PD.z0 - 0.05], [PD.x1 - PD.x0, 1.1, 0.03]);
  b.glass.box([PD.x0 - 0.05, top + 0.55, (PD.z0 + PD.z1) / 2], [0.03, 1.1, PD.z1 - PD.z0]);
  b.glass.box([PD.x1 + 0.05, top + 0.55, (PD.z0 + PD.z1) / 2], [0.03, 1.1, PD.z1 - PD.z0]);
  /* Sunbeds in rows, yellow umbrellas between them. */
  const bed = (x: number, z: number, turn: number): void => {
    b.timber.box([x, top + 0.18, z], [0.7, 0.08, 1.9], undefined, turn);
    b.cushions.box([x, top + 0.26, z], [0.64, 0.07, 1.8], undefined, turn);
  };
  for (const row of P.sunbeds) {
    if ('x' in row) {
      for (let z = row.zFrom; z <= row.zTo; z += row.every) bed(row.x, z, Math.PI / 2);
      for (let z = row.zFrom + row.every * 1.5; z <= row.zTo; z += row.every * 4) {
        umbrella(b, row.x + row.turn * 1.6, top, z);
      }
    } else {
      for (let x = row.xFrom; x <= row.xTo; x += row.every) bed(x, row.z, 0);
      for (let x = row.xFrom + row.every * 1.5; x <= row.xTo; x += row.every * 4)
        umbrella(b, x, top, row.z + 1.7);
    }
  }
  /* A pergola and a dark pavilion on the east side. */
  const px = PD.x1 - 6;
  for (let x = px - 3; x <= px + 3; x += 0.5) b.timber.box([x, top + 3, 2], [0.1, 0.2, 7]);
  for (const [dx, dz] of [
    [-3, -1.3],
    [3, -1.3],
    [-3, 5.3],
    [3, 5.3],
  ] as const) {
    b.timber.box([px + dx, top + 1.5, 2 + dz], [0.2, 3, 0.2]);
  }
  b.dark.box([px, top + 1.6, -8], [5, 3.2, 4.2]);
  b.glass.box([px - 2.52, top + 1.5, -8], [0.03, 2.6, 3.6]);
}

function umbrella(b: Batches, x: number, y: number, z: number): void {
  b.steel.add(
    new CylinderGeometry(0.03, 0.03, 2.4, 6).translate(x, y + 1.2, z),
    new Color('#d4d0c6'),
  );
  b.umbrellas.add(new ConeGeometry(1.2, 0.45, 8, 1, true).translate(x, y + 2.45, z));
}

function steps(b: Batches): void {
  const width = S.x1 - S.x0;
  const cx = (S.x0 + S.x1) / 2;
  for (let i = 0; i < S.count; i++) {
    const y = DECK_Y - (i + 1) * S.rise;
    const z = PD.z1 + i * S.tread + S.tread / 2;
    b.podium.box([cx, y / 2, z], [width, y, S.tread]);
    b.treads.box([cx, y + 0.03, z], [width + 0.04, 0.06, S.tread + 0.02]);
    /* The stair alongside: two steps to each seat, in concrete. */
    const sx = (S.stairX0 + S.stairX1) / 2;
    for (const half of [0, 1]) {
      const sy = DECK_Y - (i + 0.5 + half * 0.5) * S.rise;
      b.podium.box(
        [sx, sy / 2, z - S.tread / 4 + (half * S.tread) / 2],
        [S.stairX1 - S.stairX0, sy, S.tread / 2],
      );
    }
    b.steel.box([S.stairX1 + 0.1, y + 1.0, z], [0.05, 0.05, S.tread], new Color('#8c8f92'));
  }
}

function park(b: Batches): void {
  b.ground.box([0, -0.2, 0], [1600, 0.4, 1600]);
  /* Paths: one sweeping round the podium's west side, one east to the towers, one south. */
  strip(b.paths, sinuous([-70, -40], [-6, PD.z1 + S.count * S.tread + 6], 7, 2), 3.4, 0.05);
  strip(b.paths, sinuous([-6, PD.z1 + S.count * S.tread + 6], [60, 60], 9, 1.5), 3.4, 0.05);
  strip(b.paths, sinuous([28, -30], [34, 70], 6, 2), 3.0, 0.05);
  strip(b.paths, sinuous([-60, 70], [-6, PD.z1 + S.count * S.tread + 6], 5, 1), 3.0, 0.05);
  const seat = REST.seat.cut.cushionM;
  /* The fire-pit circles: paving, the pit, chairs round it. */
  for (const c of P.circles) {
    b.paths.add(new CylinderGeometry(c.r, c.r, 0.1, 32).translate(c.x, 0.06, c.z));
    b.fire.add(new CylinderGeometry(0.9, 1.0, 0.45, 16).translate(c.x, 0.3, c.z));
    const chairs = 7;
    for (let k = 0; k < chairs; k++) {
      const a = (k / chairs) * Math.PI * 2 + hash2(c.x, k) * 0.3;
      const x = c.x + Math.cos(a) * (c.r - 2.2);
      const z = c.z + Math.sin(a) * (c.r - 2.2);
      const col = new Color(['#e0b331', '#2e6f8e', '#d8d3c4', '#b7442f'][k % 4] ?? '#e0b331');
      /* As deep as a raccoon's thighs, so his shins come down in front of it, on a dark plinth. */
      b.chairs.box(
        [x + Math.cos(a) * 0.04, seat - 0.05, z + Math.sin(a) * 0.04],
        [0.7, 0.1, 0.38],
        col,
        -a + Math.PI / 2,
      );
      b.chairs.box(
        [x + Math.cos(a) * 0.08, (seat - 0.04) / 2, z + Math.sin(a) * 0.08],
        [0.56, seat - 0.1, 0.22],
        new Color('#2b2d30'),
        -a + Math.PI / 2,
      );
      b.chairs.box(
        [x + Math.cos(a) * 0.28, seat + 0.2, z + Math.sin(a) * 0.28],
        [0.7, 0.5, 0.1],
        col,
        -a + Math.PI / 2,
      );
    }
  }
  /* Benches along the paths. */
  for (const [x, z, t] of [
    [-40, -6, 0.6],
    [12, 38, 1.4],
    [40, 20, 0.2],
    [-20, 50, 2.2],
  ] as const) {
    b.timber.box([x, (seat + 0.06) / 2, z], [1.9, seat - 0.06, 0.4], undefined, t);
  }
}

function towers(b: Batches): void {
  for (const t of P.towers) {
    const h = t.storeys * P.storey;
    const w = t.x1 - t.x0;
    const d = t.z1 - t.z0;
    const cx = (t.x0 + t.x1) / 2;
    const cz = (t.z0 + t.z1) / 2;
    const bayW = 3.2;
    const floorsPerTile = 1;
    /* Each face a quad tiled with the curtain wall at its true size. */
    b.towers.quad([cx, h / 2, t.z1], w, h, 0, [0, 0, w / bayW, t.storeys / floorsPerTile]);
    b.towers.quad([cx, h / 2, t.z0], w, h, Math.PI, [0, 0, w / bayW, t.storeys / floorsPerTile]);
    b.towers.quad([t.x1, h / 2, cz], d, h, Math.PI / 2, [
      0,
      0,
      d / bayW,
      t.storeys / floorsPerTile,
    ]);
    b.towers.quad([t.x0, h / 2, cz], d, h, -Math.PI / 2, [
      0,
      0,
      d / bayW,
      t.storeys / floorsPerTile,
    ]);
    b.towerTops.box([cx, h + 0.3, cz], [w + 0.4, 0.6, d + 0.4]);
    b.towerTops.box([cx + w * 0.15, h + 2.2, cz - d * 0.1], [w * 0.35, 3.2, d * 0.3]);
    b.towerTops.box([cx, 2.5, cz], [w - 0.4, 5, d - 0.4]);
  }
}

function build(
  beds: readonly (readonly [number, number, number])[],
): [Key, BufferGeometry | null][] {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Batches;
  for (const [x, z, h] of beds) {
    b.beds.box([x, h / 2, z], [4.6, h, 4.6], undefined, hash2(x, z) * 0.6);
  }
  podium(b);
  steps(b);
  park(b);
  towers(b);
  return KEYS.map((k) => [k, b[k].build()]);
}

function materials(night: boolean): Record<Key, Material> {
  const wall = curtainWallTexture();
  return {
    ground: surfaceMaterial('grass', { tint: '#7fa35a', scale: 1.4, macro: 0.15 }),
    paths: surfaceMaterial('concrete', { tint: '#cfcac0', scale: 0.7 }),
    podium: surfaceMaterial('concrete', { tint: '#cbc6bc', scale: 0.8 }),
    deck: surfaceMaterial('concrete', { tint: '#d6d1c6', scale: 0.6, macro: 0.2 }),
    treads: surfaceMaterial('deck', { tint: '#b7a28a', scale: 0.8 }),
    glass: new MeshStandardMaterial({
      color: '#8fa7ae',
      roughness: 0.05,
      transparent: true,
      opacity: 0.35,
    }),
    steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }),
    cushions: new MeshStandardMaterial({ color: '#e7e3d8', roughness: 0.9 }),
    umbrellas: new MeshStandardMaterial({ color: '#e5b733', roughness: 0.8, side: DoubleSide }),
    timber: surfaceMaterial('deck', { tint: '#b9895c', scale: 0.4 }),
    dark: new MeshStandardMaterial({ color: '#25272a', roughness: 0.6 }),
    soil: surfaceMaterial('concrete', { tint: '#4a3b2e', scale: 0.4 }),
    chairs: new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    fire: new MeshStandardMaterial({
      color: '#3a3836',
      emissive: new Color('#ff8a3a'),
      emissiveIntensity: night ? 1.2 : 0,
      roughness: 0.8,
    }),
    towers: new MeshStandardMaterial({
      map: wall,
      roughness: 0.25,
      metalness: 0.3,
      envMapIntensity: 1.2,
      emissive: new Color(night ? '#b8a37a' : '#000000'),
      emissiveMap: wall,
      emissiveIntensity: night ? 0.5 : 0,
    }),
    towerTops: surfaceMaterial('concrete', { tint: '#8f8d88', scale: 0.8 }),
    beds: surfaceMaterial('grass', { tint: '#5c7b42', scale: 0.4, normalScale: 2.5, macro: 0.6 }),
  };
}

export interface ParkProps {
  readonly night: boolean;
  /** Ground-cover beds: centre x, z and height. */
  readonly beds: readonly (readonly [number, number, number])[];
}

export function Park({ night, beds }: ParkProps): React.JSX.Element {
  const built = useMemo(() => build(beds), [beds]);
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
    'podium',
    'timber',
    'umbrellas',
    'dark',
    'soil',
    'towerTops',
    'towers',
    'chairs',
    'steel',
  ]);
  return (
    <group name="terrace-gardens">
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
      <PoolView pool={PARK_POOL} night={night ? 1 : 0} />
    </group>
  );
}
