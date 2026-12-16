/**
 * The wayfinding sign kit, drawn: give it a place's placed signs (data from
 * `@roomate/content`, e.g. `riversideHallSigns()`) and it draws them all in
 * a handful of draw calls: one atlas, lit faces, painted floor faces, frames
 * and rods. Use it anywhere a place needs numbers and directions: stations,
 * the airport, the mall, the street.
 *
 *   <SignKit signs={signs} ceilingAt={(x, z) => roofY(z)} />
 *
 * `ceilingAt` is where a hanging sign's rods go up to when the sign does not
 * say (`hangTo`). Faces glow a little, the way a backlit sign does, and
 * stay readable at night.
 */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { SIGN_BODY, type PlacedSign } from '@roomate/content';
import { Many } from '../rail/parts.tsx';
import { buildSignAtlas } from './signAtlas.ts';
import { facesOf, signBatches } from './signMeshes.ts';

interface SignKitProps {
  readonly signs: readonly PlacedSign[];
  readonly ceilingAt?: (x: number, z: number) => number;
  /** How strongly the faces light themselves (0 for painted, unlit signs). */
  readonly glow?: number;
}

export function SignKit({ signs, ceilingAt, glow = 0.55 }: SignKitProps): React.JSX.Element {
  const atlas = useMemo(() => buildSignAtlas(facesOf(signs)), [signs]);
  const batches = useMemo(
    () => signBatches(signs, atlas?.cells ?? null, ceilingAt),
    [signs, atlas, ceilingAt],
  );
  const materials = useMemo(() => {
    const map = atlas?.texture ?? null;
    return {
      lit: new MeshStandardMaterial({
        map,
        emissive: 0xffffff,
        emissiveMap: map,
        emissiveIntensity: glow,
        roughness: 0.4,
        metalness: 0,
      }),
      floor: new MeshStandardMaterial({
        map,
        transparent: true,
        alphaTest: 0.35,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        roughness: 0.8,
      }),
      frame: new MeshStandardMaterial({ color: SIGN_BODY.frame, roughness: 0.45, metalness: 0.5 }),
    };
  }, [atlas, glow]);
  useEffect(
    () => () => {
      atlas?.texture.dispose();
      batches.lit.dispose();
      batches.floor.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
    [atlas, batches, materials],
  );
  return (
    <group>
      <mesh geometry={batches.lit} material={materials.lit} />
      <mesh geometry={batches.floor} material={materials.floor} receiveShadow renderOrder={1} />
      <Many pieces={batches.frames} material={materials.frame} />
      <Many pieces={batches.rods} material={materials.frame} shape="rod" castShadow={false} />
    </group>
  );
}
