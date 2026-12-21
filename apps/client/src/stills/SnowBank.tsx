/**
 * A ploughed ridge of snow, lumpy and soft, for the front of a winter
 * still. Worked out from a seed, so every take has the same bank.
 */

import { useEffect, useMemo } from 'react';
import { Float32BufferAttribute, PlaneGeometry } from 'three';
import type { StillBank } from './stillStage.ts';

function lattice(x: number, z: number, seed: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Smooth value noise, 0 to 1. */
function noise(x: number, z: number, seed: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const [u, v] = [ease(x - ix), ease(z - iz)];
  const near = lattice(ix, iz, seed) * (1 - u) + lattice(ix + 1, iz, seed) * u;
  const far = lattice(ix, iz + 1, seed) * (1 - u) + lattice(ix + 1, iz + 1, seed) * u;
  return near * (1 - v) + far * v;
}

export function SnowBank({ bank }: { readonly bank: StillBank }): React.JSX.Element {
  const { width, depth, height, seed = 1 } = bank;
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(width, depth, Math.round(width * 45), Math.round(depth * 45));
    plane.rotateX(-Math.PI / 2);
    const spots = plane.getAttribute('position');
    const heights: number[] = [];
    for (let i = 0; i < spots.count; i += 1) {
      const [x, z] = [spots.getX(i), spots.getZ(i)];
      const across = Math.max(0, 1 - (z / (depth / 2)) ** 2);
      const ends = Math.min(1, (width / 2 - Math.abs(x)) / 0.6);
      const swell = 0.62 + 0.38 * noise(x * 0.7, z * 0.7, seed);
      const lumps = 0.16 * noise(x * 3.1, z * 3.1, seed + 1) + 0.05 * noise(x * 9, z * 9, seed + 2);
      const grain = 0.004 * noise(x * 60, z * 60, seed + 3);
      heights.push(spots.getX(i));
      heights.push(across ** 0.8 * ends * height * (swell + lumps) + grain - 0.01);
      heights.push(spots.getZ(i));
    }
    plane.setAttribute('position', new Float32BufferAttribute(heights, 3));
    plane.computeVertexNormals();
    return plane;
  }, [width, depth, height, seed]);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  return (
    <mesh
      name="still-bank"
      geometry={geometry}
      position={[bank.x, bank.y ?? 0, bank.z]}
      rotation-y={((bank.turn ?? 0) * Math.PI) / 180}
      castShadow
      receiveShadow
    >
      <meshPhysicalMaterial
        color="#f6faff"
        roughness={0.82}
        sheen={0.6}
        sheenRoughness={0.6}
        sheenColor="#dfeaff"
      />
    </mesh>
  );
}
