/**
 * The land the town stands on and the wall the sea meets: a grass verge
 * from the landward fence back to the hills, a paved lane between the two
 * rows of blocks with its kerbs, paths to the entrances, and the seawall's
 * face dropping from the promenade to the sand. The beach under the town is
 * `beach/`; past its ends the shore runs on as plain sand to the haze.
 */

import { useEffect, useMemo } from 'react';
import type { BufferGeometry, Material } from 'three';
import { COAST_BEACH, COAST_LAYOUT, COAST_TOWN_BLOCKS, COAST_TOWN_SEA } from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';

const L = COAST_LAYOUT;
const B = COAST_TOWN_BLOCKS;
const FAR = 140;
/** The coast runs on past the town's ends, under the hills, to the haze. */
const COAST_REACH = 3200;
const INLAND = 700;

interface Batches {
  readonly grass: Batch;
  readonly sand: Batch;
  readonly paving: Batch;
  readonly asphalt: Batch;
  readonly wall: Batch;
}

function build(): Record<keyof Batches, BufferGeometry | null> {
  const b: Batches = {
    grass: new Batch(),
    sand: new Batch(),
    paving: new Batch(),
    asphalt: new Batch(),
    wall: new Batch(),
  };
  const length = L.trackTo - L.trackFrom + 200;
  /* The verge and the gardens, a hair under the paths. */
  b.grass.box([0, -0.05, (2.4 + FAR) / 2], [length, 0.1, FAR - 2.4]);
  /* The pavement along the front of the first row, and the lane behind it. */
  b.paving.box([0, 0.02, B.frontZ - 1.2], [length - 120, 0.06, 2.4]);
  const laneZ = (B.frontZ + B.depth + 3 + B.backRowZ) / 2;
  b.asphalt.box([0, 0.01, laneZ], [length - 80, 0.04, 6.5]);
  b.paving.box([0, 0.03, laneZ - 4.2], [length - 80, 0.08, 1.9]);
  b.paving.box([0, 0.03, laneZ + 4.2], [length - 80, 0.08, 1.9]);
  /* Beyond the town the land goes on: fields under the hills, and past the
     beach's ends a plain sand shore shelving from the wall into the water. */
  const face = L.seawall.edgeZ;
  b.grass.box([0, -0.4, (face + INLAND) / 2], [COAST_REACH, 0.6, INLAND - face]);
  const beachEnd = COAST_BEACH.length / 2 - 2;
  const reach = COAST_REACH / 2 - beachEnd;
  const shelf = face - COAST_BEACH.waterlineZ + 6;
  const shelfTilt = Math.atan2(1.1, shelf);
  for (const side of [-1, 1]) {
    b.sand.box(
      [side * (beachEnd + reach / 2), COAST_TOWN_SEA.level + 0.05, face - shelf / 2],
      [reach, 0.6, shelf],
      undefined,
      0,
      -shelfTilt,
    );
  }
  /* The seawall's face, down below the sand. */
  const drop = L.seawall.height + 1.8 - COAST_TOWN_SEA.level;
  b.wall.box([0, 0.15 - drop / 2, face - 0.35], [length, drop, 0.7]);
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, (v as Batch).build()])) as Record<
    keyof Batches,
    BufferGeometry | null
  >;
}

function materials(): Record<keyof Batches, Material> {
  return {
    sand: surfaceMaterial('concrete', { tint: '#d6c3a0', scale: 0.7, macro: 0.4 }),
    grass: surfaceMaterial('grass', { tint: '#a8bd86', macro: 0.35, scale: 1.6 }),
    paving: surfaceMaterial('pavement', { tint: '#ded6c8' }),
    asphalt: surfaceMaterial('asphalt', { tint: '#b8babd' }),
    wall: surfaceMaterial('concrete', { tint: '#c9c0b0', macro: 0.9 }),
  };
}

export function Ground(): React.JSX.Element {
  const geometries = useMemo(build, []);
  const m = useMemo(materials, []);
  useEffect(
    () => () => {
      for (const g of Object.values(geometries)) g?.dispose();
      for (const mat of Object.values(m)) mat.dispose();
    },
    [geometries, m],
  );
  return (
    <group name="coast-ground">
      {(Object.keys(geometries) as (keyof Batches)[]).map((key) => {
        const g = geometries[key];
        return g === null ? null : <mesh key={key} geometry={g} material={m[key]} receiveShadow />;
      })}
    </group>
  );
}
