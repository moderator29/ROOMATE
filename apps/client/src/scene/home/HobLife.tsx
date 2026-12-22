/** Gas under the two rings in use, and steam off the pot. One draw, in the hearth's own shader. */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { BufferGeometry } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { RINGS } from '../props/kinds/loft/kitchen.ts';
import { FireQuads, fireMaterial, GAS, STEAM } from './fire.ts';

/** The rings that are lit: the pan's, and the pot's. */
const LIT = [0, 1] as const;
const JETS = 14;
const PUFFS = 9;

function hobGeometry(top: number): BufferGeometry {
  const quads = new FireQuads();
  for (const ring of LIT) {
    const [x, z] = RINGS[ring] ?? [0, 0];
    for (let i = 0; i < JETS; i += 1) {
      const a = (i / JETS) * Math.PI * 2;
      const [cx, cz] = [x + Math.cos(a) * 0.066, z + Math.sin(a) * 0.066];
      const [dx, dz] = [-Math.sin(a) * 0.011, Math.cos(a) * 0.011];
      const [ox, oz] = [Math.cos(a) * 0.014, Math.sin(a) * 0.014];
      quads.add(
        [
          [cx - dx, top + 0.008, cz - dz],
          [cx + dx, top + 0.008, cz + dz],
          [cx + dx + ox, top + 0.036, cz + dz + oz],
          [cx - dx + ox, top + 0.036, cz - dz + oz],
        ],
        GAS,
        (i * 0.37 + ring * 0.11) % 1,
      );
    }
  }
  /* Off the big pot, where its lid stands open, and a little off the pan. */
  const [potX, potZ] = RINGS[1] ?? [0, 0];
  const [panX, panZ] = RINGS[0] ?? [0, 0];
  for (let i = 0; i < PUFFS; i += 1) {
    const pan = i % 4 === 3;
    const at = [
      (pan ? panX : potX - 0.05) + ((i * 0.618) % 1) * 0.05,
      top + (pan ? 0.06 : 0.17),
      pan ? panZ : potZ + 0.02,
    ] as const;
    quads.add([at, at, at, at], STEAM, (i * 0.618) % 1, 0, pan ? 0.1 : 0.16);
  }
  return quads.build();
}

export function HobLife({ range }: { readonly range: InteriorObjectDef }): React.JSX.Element {
  const geometry = useMemo(() => hobGeometry(range.height), [range.height]);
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
      name="hob-life"
      geometry={geometry}
      material={material}
      position={[range.x, range.elevation ?? 0, range.z]}
      rotation-y={(range.rotation * Math.PI) / 180}
      frustumCulled={false}
      renderOrder={5}
    />
  );
}
