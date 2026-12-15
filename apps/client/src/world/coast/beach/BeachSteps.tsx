/**
 * The flights of steps from the promenade down to the sand, one at each
 * gap in the railing: concrete treads between two low cheek walls, with a
 * galvanised handrail down each side. The walkway on the sand starts at
 * the foot (`BeachFurniture.tsx`).
 */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial, type BufferGeometry } from 'three';
import { COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import { Batch } from '../../districts/batch.ts';
import { surfaceMaterial } from '../../districts/surfaceMaterial.ts';
import { sandY } from './beachLayout.ts';

const TOP = 0.15;
const RISE = 0.17;
const GOING = 0.32;
const WIDTH = COAST_BEACH.walkwayWidth + 0.6;

function build(): { stone: BufferGeometry | null; rail: BufferGeometry | null } {
  const stone = new Batch();
  const rail = new Batch();
  const edge = COAST_LAYOUT.seawall.edgeZ;
  for (const x of COAST_BEACH.stepsX) {
    const count = Math.max(2, Math.ceil((TOP - sandY(x, edge - 2)) / RISE));
    const rise = (TOP - sandY(x, edge - count * GOING)) / count;
    const foot = TOP - count * rise;
    for (let i = 0; i < count; i += 1) {
      const top = TOP - (i + 1) * rise;
      const z = edge - (i + 0.5) * GOING;
      /* Each tread runs down into the sand, so no step floats. */
      stone.box([x, (top + foot - 0.4) / 2, z], [WIDTH, top - foot + 0.4, GOING]);
    }
    const run = count * GOING;
    for (const side of [-1, 1]) {
      const cx = x + side * (WIDTH / 2 + 0.12);
      const tilt = Math.atan2(TOP - foot, run);
      stone.box(
        [cx, (TOP + foot) / 2 + 0.05, edge - run / 2],
        [0.24, 0.5, Math.hypot(run, TOP - foot)],
        undefined,
        0,
        -tilt,
      );
      rail.box(
        [cx, (TOP + foot) / 2 + 0.95, edge - run / 2],
        [0.05, 0.05, Math.hypot(run, TOP - foot) + 0.3],
        undefined,
        0,
        -tilt,
      );
      for (const k of [0.15, 0.85]) {
        rail.box([cx, TOP - (TOP - foot) * k + 0.6, edge - run * k], [0.05, 0.75, 0.05]);
      }
    }
  }
  return { stone: stone.build(), rail: rail.build() };
}

export function BeachSteps(): React.JSX.Element {
  const g = useMemo(build, []);
  const m = useMemo(
    () => ({
      stone: surfaceMaterial('concrete', { tint: '#d9d0c0', macro: 0.5 }),
      rail: new MeshStandardMaterial({ color: '#c9cfd3', roughness: 0.35, metalness: 0.75 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      g.stone?.dispose();
      g.rail?.dispose();
      m.stone.dispose();
      m.rail.dispose();
    },
    [g, m],
  );
  return (
    <group name="coast-beach-steps">
      {g.stone === null ? null : (
        <mesh geometry={g.stone} material={m.stone} castShadow receiveShadow />
      )}
      {g.rail === null ? null : <mesh geometry={g.rail} material={m.rail} castShadow />}
    </group>
  );
}
