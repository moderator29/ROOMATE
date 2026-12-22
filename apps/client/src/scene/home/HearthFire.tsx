/**
 * The fire in a loft hearth: soft layered flame, sparks going up the flue
 * and the light it throws on its own slab, moving with it.
 *
 * Three sheets stood one behind another carry a noise that climbs, narrower
 * and yellower towards the heart, so from any side the edges are soft and
 * no two moments are the same shape. The sparks and the hearth's glow are in
 * the same mesh and the same shader, told apart by an attribute: one draw.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { BufferGeometry } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { OPEN } from '../props/kinds/loft/hearth.ts';
import { FireQuads, fireMaterial, FLAME, GLOW, SPARK } from './fire.ts';

const SPARKS = 14;

function fireGeometry(depth: number): BufferGeometry {
  const quads = new FireQuads();
  const front = depth / 2;
  const half = OPEN.w * 0.4;
  const top = OPEN.floor + 0.05 + OPEN.h * 0.86;
  for (const [z, seed, deep, turn] of [
    [front - 0.25, 0.13, 0, 0],
    [front - 0.17, 0.57, 0.5, 0.22],
    [front - 0.11, 0.91, 1, -0.16],
  ] as const) {
    const w = half * (1 - deep * 0.24);
    const dz = Math.sin(turn) * w;
    const tall = top - deep * 0.14;
    quads.add(
      [
        [-w, OPEN.floor + 0.05, z - dz],
        [w, OPEN.floor + 0.05, z + dz],
        [w, tall, z + dz],
        [-w, tall, z - dz],
      ],
      FLAME,
      seed,
      deep,
    );
  }
  for (let i = 0; i < SPARKS; i += 1) {
    const seed = (i * 0.618) % 1;
    const x = (seed - 0.5) * half * 1.3;
    const r = 0.007 + (i % 3) * 0.002;
    const z = front - 0.12;
    const y = 0.2;
    quads.add(
      [
        [x - r, y - r, z],
        [x + r, y - r, z],
        [x + r, y + r, z],
        [x - r, y + r, z],
      ],
      SPARK,
      seed,
      0,
    );
  }
  /* On the slab, and out over the boards in front of it. */
  quads.add(
    [
      [-1.35, 0.066, front + 1.25],
      [1.35, 0.066, front + 1.25],
      [1.35, 0.066, front - 0.75],
      [-1.35, 0.066, front - 0.75],
    ],
    GLOW,
    0,
    0,
  );
  return quads.build();
}

export function HearthFire({ hearth }: { readonly hearth: InteriorObjectDef }): React.JSX.Element {
  const geometry = useMemo(() => fireGeometry(hearth.depth), [hearth.depth]);
  const material = useMemo(fireMaterial, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ clock }) => {
    const time = material.uniforms['uTime'];
    if (time !== undefined) time.value = clock.elapsedTime;
  });
  return (
    <mesh
      name="hearth-fire"
      geometry={geometry}
      material={material}
      position={[hearth.x, hearth.elevation ?? 0, hearth.z]}
      rotation-y={(hearth.rotation * Math.PI) / 180}
      renderOrder={5}
    />
  );
}
