/**
 * Palm Corner's streets (times-square ref 07): the divided avenue with its
 * kerbed median, lane lines, a bike lane in green, the cross street with
 * its crossings, pavements, street lamps lit at dusk, the stucco blocks
 * with tiled roofs and cafés along both sides, towers far behind, palms
 * and broadleaf trees, and cars parked along the kerbs.
 */

import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import { DUSK_CORNER, type SpeciesId } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { Batch } from '../districts/batch.ts';
import { KerbCars, type KerbSpot } from '../districts/KerbCars.tsx';
import { lightPoolTexture } from '../districts/facadeTextures.ts';
import { hash2 } from '../districts/noise.ts';
import { StreetBlocks, type Lot, type StreetLook } from '../districts/StreetBlocks.tsx';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { Planting } from '../landscape/Planting.tsx';

const C = DUSK_CORNER;
const SPAN = 700;
/** The kerb lines, out from the avenue's centre. */
const KERB = C.medianHalf + C.carriageway;
const FRONT = KERB + C.pavement;

const LOOK: StreetLook = {
  renders: ['#e3d6bf', '#dccbb0', '#e8dcc6', '#d9c3a5', '#e0d2bd', '#cdbca3'],
  accents: ['#a68f74', '#8d7b66', '#b49a7a', '#7e6f60'],
  awnings: ['#8e2f2a', '#2f5a3e', '#7a2b2f', '#2e4a5c', '#9a4a2a'],
  storey: C.storey,
  shopHeight: C.shopHeight,
};

const TOWER_LOOK: StreetLook = {
  renders: ['#b9b6ae', '#a9a7a2', '#c2bcb0'],
  accents: ['#6f6d6a', '#7d7a74'],
  awnings: ['#3f4a5e'],
  storey: 3.4,
  shopHeight: 4.2,
};

function lots(face: 1 | -1, roof: 'flat' | 'tile', seedBase: number): Lot[] {
  const out: Lot[] = [];
  let x = C.lotsFrom;
  let k = 0;
  while (x < C.lotsTo) {
    const w = 8 + hash2(seedBase + k, 1.3) * 10;
    const x1 = x + w;
    if (x1 > -C.crossHalf - 3 && x < C.crossHalf + 3) {
      /* The corner: start again on the far side of the cross street. */
      x = C.crossHalf + 3;
      k++;
      continue;
    }
    out.push({
      x0: x,
      x1,
      front: -face * FRONT,
      face,
      depth: C.lotDepth,
      storeys:
        C.storeys[0] + Math.floor(hash2(seedBase + k, 2.7) * (C.storeys[1] - C.storeys[0] + 1)),
      shop: hash2(seedBase + k, 3.9) < 0.85,
      roof: hash2(seedBase + k, 4.4) < 0.75 ? roof : 'flat',
      seed: seedBase + k,
    });
    x = x1 + (hash2(seedBase + k, 5.1) > 0.75 ? 1.5 : 0.1);
    k++;
  }
  return out;
}

function towers(): Lot[] {
  return [-140, -90, -20, 40, 120].map((x, i) => ({
    x0: x,
    x1: x + 26 + hash2(i, 1) * 12,
    front: C.towersZ + hash2(i, 2) * 60,
    face: -1,
    depth: 24,
    storeys: 12 + Math.floor(hash2(i, 3) * 14),
    shop: true,
    roof: 'flat',
    seed: 4000 + i,
  }));
}

type Key =
  'pools' | 'hedge' | 'asphalt' | 'paving' | 'kerb' | 'paint' | 'green' | 'soil' | 'lamps' | 'glow';
const KEYS: readonly Key[] = [
  'pools',
  'hedge',
  'asphalt',
  'paving',
  'kerb',
  'paint',
  'green',
  'soil',
  'lamps',
  'glow',
];

function build(): [Key, BufferGeometry | null][] {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Record<Key, Batch>;
  const white = new Color('#ecebe4');
  const yellow = new Color('#d8a632');
  b.asphalt.box([0, -0.05, 0], [SPAN, 0.1, KERB * 2]);
  b.asphalt.box([0, -0.06, 0], [C.crossHalf * 2, 0.1, SPAN]);
  for (const s of [-1, 1] as const) {
    /* Pavements, cut at the cross street, with their kerbs. */
    for (const side of [-1, 1] as const) {
      const x0 = side === -1 ? -SPAN / 2 : C.crossHalf;
      const x1 = side === -1 ? -C.crossHalf : SPAN / 2;
      b.paving.box(
        [(x0 + x1) / 2, 0.07, s * (KERB + C.pavement / 2 + 30)],
        [x1 - x0, 0.14, C.pavement + 60],
      );
      b.kerb.box([(x0 + x1) / 2, 0.08, s * (KERB + 0.1)], [x1 - x0, 0.16, 0.22]);
    }
    /* Lane lines: a dashed white between lanes, the bike lane in green at the kerb. */
    for (let x = -SPAN / 2; x < SPAN / 2; x += 9) {
      if (Math.abs(x) < C.crossHalf + 4) continue;
      b.paint.box([x, 0.006, s * (C.medianHalf + 3.4)], [3.5, 0.01, 0.13], white);
    }
    b.green.box([0, 0.004, s * (KERB - 1.0)], [SPAN, 0.01, 1.6]);
    b.paint.box([0, 0.007, s * (KERB - 1.85)], [SPAN, 0.01, 0.12], white);
    b.paint.box([0, 0.007, s * (C.medianHalf + 0.35)], [SPAN, 0.01, 0.12], yellow);
    /* The crossings over the avenue, either side of the junction. */
    for (const cx of [-C.crossHalf - 2.5, C.crossHalf + 2.5]) {
      for (let z = -KERB + 0.6; z < KERB; z += 1.2) {
        if (Math.abs(z) < C.medianHalf) continue;
        b.paint.box([cx, 0.008, z], [3.2, 0.01, 0.6], white);
      }
    }
    /* Street lamps on both pavements, a warm head on an arm over the road. */
    for (let x = -SPAN / 2 + 8; x < SPAN / 2; x += C.lampEvery) {
      if (Math.abs(x) < C.crossHalf + 2) continue;
      const z = s * (KERB + 0.7);
      b.lamps.add(new CylinderGeometry(0.08, 0.12, 8.4, 10).translate(x, 4.2, z));
      b.lamps.box([x, 8.3, z - s * 1.0], [0.08, 0.08, 2.0]);
      b.lamps.box([x, 8.2, z - s * 1.95], [0.34, 0.16, 0.6]);
      b.glow.box([x, 8.11, z - s * 1.95], [0.26, 0.03, 0.5]);
      /* The light it throws on the road and the pavement. */
      const pool = new PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(x, 0.05, z - s * 1.4);
      b.pools.add(pool);
    }
  }
  /* The median: a raised kerbed bed the hedge grows in. */
  b.kerb.box([0, 0.1, 0], [SPAN, 0.2, C.medianHalf * 2]);
  b.soil.box([0, 0.21, 0], [SPAN, 0.04, C.medianHalf * 2 - 0.3]);
  /* The clipped hedge on it, in runs broken at the junction and now and then for a tree. */
  for (let x = -SPAN / 2 + 4; x < SPAN / 2 - 4; x += 8) {
    if (Math.abs(x) < C.crossHalf + 6) continue;
    const h = C.hedgeHeight * (0.94 + hash2(x, 8.1) * 0.12);
    const w = C.medianHalf * 1.5;
    b.hedge.box([x, 0.2 + (h - 0.25) / 2, 0], [7.7, h - 0.25, w]);
    b.hedge.box([x, 0.2 + h - 0.14, 0], [7.5, 0.28, w - 0.25]);
  }
  return KEYS.map((k) => [k, b[k].build()]);
}

function materials(night: boolean): Record<Key, Material> {
  return {
    pools: new MeshBasicMaterial({
      map: lightPoolTexture(),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      opacity: night ? 0.5 : 0,
      fog: true,
    }),
    hedge: surfaceMaterial('grass', { tint: '#5d7a45', scale: 0.3, normalScale: 2.5, macro: 0.5 }),
    asphalt: surfaceMaterial('asphalt', { tint: '#a9aaab' }),
    paving: surfaceMaterial('tiles', { tint: '#cfc6b6', scale: 0.8 }),
    kerb: surfaceMaterial('granite', { tint: '#c7c1b5', scale: 0.5 }),
    paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    green: new MeshStandardMaterial({ color: '#4f7a46', roughness: 0.85 }),
    soil: surfaceMaterial('concrete', { tint: '#4c3c2e', scale: 0.4 }),
    lamps: new MeshStandardMaterial({ color: '#3a3b3e', roughness: 0.5, metalness: 0.6 }),
    glow: new MeshStandardMaterial({
      color: '#fff1d0',
      emissive: new Color('#ffd590'),
      emissiveIntensity: night ? 4 : 0.3,
    }),
  };
}

function plants(): PlantRecord[] {
  const out: PlantRecord[] = [];
  const add = (species: SpeciesId, x: number, z: number, height: number, spread: number): void => {
    const i = out.length;
    out.push({
      id: `palm-corner-${species}-${i}`,
      species,
      x,
      z,
      y: 0,
      rotationY: hash2(i, 0.5) * Math.PI * 2,
      height,
      spread,
      lean: species === 'date-palm' ? 0.06 : 0.02,
      leanToward: hash2(i, 1.5) * Math.PI * 2,
      tint: hash2(i, 2.5) * 2 - 1,
    });
  };
  /* A tree in the median now and then. */
  for (let x = -SPAN / 2 + 4; x < SPAN / 2 - 4; x += 8) {
    if (Math.abs(x) < C.crossHalf + 6) continue;
    if (Math.round(x) % 40 === 0) add('street-plane', x + 2, 0, 9, 6);
  }
  /* Palms and broadleaf trees along both pavements. */
  for (const s of [-1, 1] as const) {
    for (let x = -SPAN / 2 + 12; x < SPAN / 2; x += C.palmEvery) {
      if (Math.abs(x) < C.crossHalf + 4) continue;
      const r = hash2(x, s);
      const z = s * (KERB + 1.4);
      if (r < 0.45) add('date-palm', x, z, 11 + r * 8, 5);
      else if (r < 0.75) add('windmill-palm', x, z, 6 + r * 3, 3);
      else add('street-plane', x, z, 8 + r * 3, 6);
    }
  }
  return out;
}

function kerbSpots(): KerbSpot[] {
  const out: KerbSpot[] = [];
  for (const s of [-1, 1] as const) {
    for (let x = -160; x < 160; x += 6.2) {
      if (Math.abs(x) < C.crossHalf + 12) continue;
      if (hash2(x, s * 3) < 0.4) continue;
      out.push({ x, z: s * (KERB - 2.9), facing: s === 1 ? -Math.PI / 2 : Math.PI / 2 });
    }
  }
  /* The nearest first, so they get the finer detail. */
  return out.sort((a, b) => Math.abs(a.x + 20) - Math.abs(b.x + 20));
}

export function CornerStreet({ night }: { readonly night: boolean }): React.JSX.Element {
  const built = useMemo(build, []);
  const m = useMemo(() => materials(night), [night]);
  const blockLots = useMemo(() => [...lots(-1, 'tile', 10), ...lots(1, 'tile', 400)], []);
  const towerLots = useMemo(towers, []);
  const plantList = useMemo(plants, []);
  const spots = useMemo(kerbSpots, []);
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
  return (
    <group name="palm-corner">
      {built.map(([key, g]) =>
        g === null ? null : (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            castShadow={key === 'lamps' || key === 'hedge'}
            receiveShadow={key !== 'pools'}
          />
        ),
      )}
      <StreetBlocks lots={blockLots} look={LOOK} night={night} />
      <StreetBlocks lots={towerLots} look={TOWER_LOOK} night={night} />
      <Planting plants={plantList} wind={0.25} />
      <KerbCars spots={spots} near={8} seed={2} />
    </group>
  );
}
