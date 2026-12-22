/**
 * The quarter round Kestrel Rise (ref 13): a street each side of the
 * viaduct, lined with walk-ups and small blocks with shops at their feet,
 * a back row behind a lane, a cross street passing under the line, and
 * concrete poles carrying wires along every street. The ground under the
 * viaduct is paved, with parked bicycles in racks.
 */

import { useEffect, useMemo } from 'react';
import { Color, MeshStandardMaterial, type BufferGeometry, type Material } from 'three';
import { STATION_QUARTER } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { StreetBlocks, type Lot, type StreetLook } from '../districts/StreetBlocks.tsx';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { pole, wire, type PoleTop } from '../districts/utility.ts';
import { Planting } from '../landscape/Planting.tsx';

const Q = STATION_QUARTER;
const SPAN = 900;

export const QUARTER_LOOK: StreetLook = {
  renders: ['#d9d0c0', '#cfc5b3', '#e0d6c4', '#c9c2b6', '#d6c7ad', '#bfb8ad'],
  accents: ['#8f8577', '#a39785', '#7d7a74', '#9c8c76'],
  awnings: ['#7c3a2f', '#2f5a52', '#8a6a2e', '#3f4a5e', '#6b2f3a'],
  storey: Q.storey,
  shopHeight: Q.shopHeight,
};

function lotsAlong(
  front: number,
  face: 1 | -1,
  shops: number,
  seedBase: number,
  storeys: readonly [number, number] = Q.storeys,
  far = false,
): Lot[] {
  const out: Lot[] = [];
  let x = Q.lotsFrom;
  let k = 0;
  while (x < Q.lotsTo) {
    const r = hash2(seedBase + k, 1.7);
    const w = 6 + r * 9;
    const x1 = x + w;
    const clear = Math.abs((x + x1) / 2 - Q.crossStreetX) < Q.crossStreetHalf + 2.5 + w / 2;
    if (!clear) {
      out.push({
        x0: x,
        x1,
        front,
        face,
        depth: Q.lotDepth - hash2(seedBase + k, 3.3) * 3,
        storeys: storeys[0] + Math.floor(hash2(seedBase + k, 2.9) * (storeys[1] - storeys[0] + 1)),
        shop: hash2(seedBase + k, 4.1) < shops,
        roof: 'flat',
        far,
        seed: seedBase + k,
      });
    }
    x = x1 + (hash2(seedBase + k, 5.3) > 0.7 ? 1.2 : 0.05);
    k++;
  }
  return out;
}

export function quarterLots(): Lot[] {
  return [
    ...lotsAlong(Q.frontZ, -1, 0.9, 100),
    ...lotsAlong(-Q.frontZ, 1, 0.9, 300),
    ...lotsAlong(Q.backFrontZ, -1, 0.3, 500),
    ...lotsAlong(-Q.backFrontZ, 1, 0.3, 700),
    ...Q.farRows.flatMap((z, i) => [
      ...lotsAlong(z, -1, 0.2, 900 + i * 200, [4, 9], true),
      ...lotsAlong(-z, 1, 0.2, 1000 + i * 200, [4, 9], true),
    ]),
  ];
}

type Key =
  | 'land'
  | 'asphalt'
  | 'paving'
  | 'kerb'
  | 'paint'
  | 'under'
  | 'poles'
  | 'steel'
  | 'insulators'
  | 'hazard'
  | 'wires'
  | 'bikes';
const KEYS: readonly Key[] = [
  'land',
  'asphalt',
  'paving',
  'kerb',
  'paint',
  'under',
  'poles',
  'steel',
  'insulators',
  'hazard',
  'wires',
  'bikes',
];

/** Everything of the quarter that is not a building, a plant or a person, by material. */
export function quarterParts(): [Key, BufferGeometry | null][] {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Record<Key, Batch>;
  const white = new Color('#ecebe4');
  /* The land the quarter stands on, out to the ridges. */
  b.land.box([0, -0.35, 0], [4000, 0.5, 4000]);
  for (const s of [-1, 1] as const) {
    const z = s * Q.streetZ;
    b.asphalt.box([0, -0.05, z], [SPAN, 0.1, Q.streetHalf * 2]);
    for (let x = -SPAN / 2 + 2; x < SPAN / 2; x += 9) {
      b.paint.box([x, 0.005, z], [4, 0.01, 0.14], white);
    }
    /* Pavements to the shop fronts, with a kerb. */
    const inner = z - s * (Q.streetHalf + Q.pavement / 2);
    const outer = (z + s * Q.streetHalf + s * Q.frontZ) / 2;
    b.paving.box([0, 0.06, outer], [SPAN, 0.12, Q.frontZ - Q.streetZ - Q.streetHalf]);
    b.paving.box([0, 0.06, inner], [SPAN, 0.12, Q.pavement]);
    b.kerb.box([0, 0.07, z + s * (Q.streetHalf + 0.1)], [SPAN, 0.14, 0.2]);
    b.kerb.box([0, 0.07, z - s * (Q.streetHalf + 0.1)], [SPAN, 0.14, 0.2]);
    /* The back lane and the land past the back row. */
    b.asphalt.box(
      [0, -0.04, (s * (Q.frontZ + Q.lotDepth + Q.backFrontZ)) / 2],
      [SPAN, 0.1, Q.backFrontZ - Q.frontZ - Q.lotDepth + 2],
    );
    b.paving.box([0, -0.06, s * (Q.backFrontZ + 40)], [SPAN, 0.1, 80]);
  }
  /* Under the viaduct: paving, and bicycle racks between the piers. */
  const underW = (Q.streetZ - Q.streetHalf - Q.pavement) * 2;
  b.under.box([0, 0.02, 0], [SPAN, 0.1, underW]);
  for (let x = -120; x < 120; x += 18) {
    if (Math.abs(x - Q.crossStreetX) < 12) continue;
    for (let k = 0; k < 6; k++) {
      const bx = x + 3 + k * 0.7;
      b.steel.box([bx, 0.4, -2], [0.05, 0.8, 0.05], new Color('#9a9da0'));
      if (hash2(bx, 2) > 0.35) {
        const c = new Color().setHSL(hash2(bx, 3), 0.45, 0.35);
        b.bikes.box([bx, 0.55, -2.1], [0.06, 0.05, 1.6], c);
        b.bikes.box([bx, 0.35, -2.6], [0.04, 0.66, 0.66], new Color('#1d1e20'));
        b.bikes.box([bx, 0.35, -1.5], [0.04, 0.66, 0.66], new Color('#1d1e20'));
      }
    }
  }
  /* The cross street under the line. */
  b.asphalt.box([Q.crossStreetX, -0.03, 0], [Q.crossStreetHalf * 2, 0.1, 260]);
  for (const s of [-1, 1] as const) {
    for (let k = 0; k < 7; k++) {
      b.paint.box(
        [Q.crossStreetX - 3.6 + k * 1.2, 0.012, s * (Q.streetZ + Q.streetHalf + 1.6)],
        [0.6, 0.01, 2.6],
        white,
      );
    }
  }
  /* Poles and wires along both streets, on the far pavement. */
  for (const s of [-1, 1] as const) {
    const z = s * (Q.streetZ + Q.streetHalf + 0.6);
    let last: PoleTop | null = null;
    let k = 0;
    for (let x = Q.lotsFrom - 4; x < Q.lotsTo + 4; x += 28 + hash2(x, s) * 6) {
      if (Math.abs(x - Q.crossStreetX) < Q.crossStreetHalf + 1) continue;
      const top = pole(b, x, z, 9.5 + hash2(k, s) * 1.2, k + (s === 1 ? 0 : 500));
      if (last !== null) {
        top.arms.forEach((p, i) => {
          const from = last?.arms[i];
          if (from !== undefined) wire(b.wires, from, p, 0.5 + (i % 3) * 0.1);
        });
        top.low.forEach((p, i) => {
          const from = last?.low[i];
          if (from !== undefined) wire(b.wires, from, p, 0.7, 0.035);
        });
      }
      /* A service drop to the shop behind on most poles. */
      const arm = top.arms[0];
      if (arm !== undefined && hash2(x, 7) > 0.35) {
        wire(b.wires, arm, [x + 3, 7.5, s * Q.frontZ], 0.5, 0.014);
      }
      last = top;
      k++;
    }
  }
  return KEYS.map((k) => [k, b[k].build()]);
}

function materials(): Record<Key, Material> {
  return {
    land: surfaceMaterial('grass', { tint: '#a3b384', scale: 2, macro: 0.4 }),
    asphalt: surfaceMaterial('asphalt', { tint: '#b4b5b6' }),
    paving: surfaceMaterial('pavement', { tint: '#d6cfc2' }),
    kerb: surfaceMaterial('granite', { tint: '#cfcac0', scale: 0.5 }),
    paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    under: surfaceMaterial('concrete', { tint: '#b9b3a8', scale: 0.8 }),
    poles: surfaceMaterial('concrete', { tint: '#c8c3b8', scale: 0.4 }),
    steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }),
    insulators: new MeshStandardMaterial({ color: '#7b5a44', roughness: 0.3 }),
    hazard: new MeshStandardMaterial({ color: '#d9b437', roughness: 0.6 }),
    wires: new MeshStandardMaterial({ color: '#232425', roughness: 0.6, metalness: 0.3 }),
    bikes: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }),
  };
}

function trees(): PlantRecord[] {
  const out: PlantRecord[] = [];
  for (const s of [-1, 1] as const) {
    for (let x = -200; x < 200; x += 16 + hash2(x, s) * 10) {
      if (Math.abs(x - Q.crossStreetX) < 10) continue;
      const i = out.length;
      out.push({
        id: `kestrel-tree-${i}`,
        species: hash2(i, 1) > 0.5 ? 'street-plane' : 'field-maple',
        x,
        z: s * (Q.streetZ - Q.streetHalf - 1.3),
        y: 0,
        rotationY: hash2(i, 2) * Math.PI * 2,
        height: 6.5 + hash2(i, 3) * 3,
        spread: 4.5 + hash2(i, 4) * 2,
        lean: 0.02,
        leanToward: hash2(i, 5) * Math.PI * 2,
        tint: hash2(i, 6) * 2 - 1,
      });
    }
  }
  return out;
}

export function Quarter({ night }: { readonly night: boolean }): React.JSX.Element {
  const built = useMemo(quarterParts, []);
  const m = useMemo(materials, []);
  const lots = useMemo(quarterLots, []);
  const plants = useMemo(trees, []);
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
    <group name="kestrel-quarter">
      {built.map(([key, g]) =>
        g === null ? null : (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            castShadow={key === 'poles' || key === 'steel'}
            receiveShadow
          />
        ),
      )}
      <StreetBlocks lots={lots} look={QUARTER_LOOK} night={night} />
      <Planting plants={plants} wind={0.2} />
    </group>
  );
}
