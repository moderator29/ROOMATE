/**
 * The land the town stands on and the wall the sea meets: a grass verge
 * from the landward fence back to the hills, a paved lane between the two
 * rows of blocks with its kerbs, paths to the entrances, and the seawall's
 * face dropping from the promenade to the water with a toe of rock armour.
 */

import { useEffect, useMemo } from 'react';
import { Color, IcosahedronGeometry, type BufferGeometry, type Material } from 'three';
import { COAST_LAYOUT, COAST_TOWN_BLOCKS, COAST_TOWN_SEA } from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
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
  readonly rocks: Batch;
}

function build(): Record<keyof Batches, BufferGeometry | null> {
  const b: Batches = {
    grass: new Batch(),
    sand: new Batch(),
    paving: new Batch(),
    asphalt: new Batch(),
    wall: new Batch(),
    rocks: new Batch(),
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
  /* Beyond the town the land goes on: fields under the hills, and a sand
     shore shelving into the water where the seawall stops. */
  const face0 = L.seawall.edgeZ;
  b.grass.box([0, -0.4, (face0 + INLAND) / 2], [COAST_REACH, 0.6, INLAND - face0]);
  b.sand.box([0, -0.95, face0 - 3], [COAST_REACH, 0.6, 9], undefined, 0, -0.12);
  /* The seawall's face, down to the water, with rock armour at its foot. */
  const face = L.seawall.edgeZ;
  const drop = L.seawall.height + 1.8 - COAST_TOWN_SEA.level;
  b.wall.box([0, 0.15 - drop / 2, face - 0.35], [length, drop, 0.7]);
  for (let x = L.trackFrom - 60; x < L.trackTo + 60; x += 1.6) {
    const r = hash2(x, 3.3);
    const size = 1.1 + r * 1.3;
    const rock = new IcosahedronGeometry(size / 2, 0);
    rock.scale(1.2, 0.7, 1);
    rock.rotateY(r * 6);
    rock.translate(x, COAST_TOWN_SEA.level + 0.1 + r * 0.3, face - 1.2 - hash2(x, 4.4) * 1.6);
    b.rocks.add(rock, new Color().setHSL(0.08, 0.06, 0.36 + r * 0.12));
  }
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
    rocks: surfaceMaterial('concrete', { vertexColors: true, scale: 0.5, normalScale: 1.5 }),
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
        return g === null ? null : (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            receiveShadow
            castShadow={key === 'rocks'}
          />
        );
      })}
    </group>
  );
}
