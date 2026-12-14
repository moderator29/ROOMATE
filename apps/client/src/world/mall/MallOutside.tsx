/**
 * What the mall's glass looks out on until Lane 11's plaza and Lane 2's
 * Tower Quay are placed round it: a paved forecourt in large pale slabs and
 * the glass towers across the square, so no window ever shows a void. A
 * stand-in, swapped out when the mall is placed in the city.
 */

import { useEffect, useMemo } from 'react';
import { Color, MeshStandardMaterial } from 'three';
import { MALL_FOOTPRINT } from '@roomate/content';
import { meteredBox } from './mallGeometry.ts';
import { curtainWallTexture, limestoneTexture } from './mallTextures.ts';

interface Tower {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}

const TOWERS: readonly Tower[] = [
  { x: -120, z: -40, w: 28, d: 28, h: 96 },
  { x: -126, z: 6, w: 24, d: 30, h: 130 },
  { x: -116, z: 52, w: 30, d: 26, h: 80 },
  { x: -170, z: -10, w: 34, d: 34, h: 160 },
  { x: -84, z: -80, w: 30, d: 24, h: 60 },
  { x: -84, z: 82, w: 30, d: 24, h: 70 },
  { x: 0, z: -90, w: 60, d: 26, h: 90 },
  { x: 10, z: 92, w: 60, d: 26, h: 110 },
];

interface MallOutsideProps {
  readonly hour: number;
}

export function MallOutside({ hour }: MallOutsideProps): React.JSX.Element {
  const night = hour < 7 || hour >= 19;
  const towers = useMemo(() => TOWERS.map((tower) => meteredBox(tower.w, tower.h, tower.d, 0)), []);
  const { ground, glass } = useMemo(() => {
    const paving = limestoneTexture();
    paving.repeat.set(1 / 2.4, 1 / 2.4);
    const wall = curtainWallTexture();
    return {
      ground: new MeshStandardMaterial({
        map: paving,
        color: new Color('#d8d4cc'),
        roughness: 0.7,
      }),
      glass: new MeshStandardMaterial({
        map: wall,
        emissiveMap: wall,
        emissive: new Color('#ffffff'),
        emissiveIntensity: 0,
        roughness: 0.15,
        metalness: 0.5,
      }),
    };
  }, []);
  useEffect(() => {
    glass.emissiveIntensity = night ? 0.6 : 0.05;
    /* After dark the forecourt is a dark, wet-looking stone under the towers' light, not a pale day slab. */
    ground.color.set(night ? '#3a3b3f' : '#d8d4cc');
    ground.roughness = night ? 0.35 : 0.7;
  }, [glass, ground, night]);
  useEffect(
    () => () => {
      ground.map?.dispose();
      ground.dispose();
      glass.map?.dispose();
      glass.dispose();
      for (const geometry of towers) geometry.dispose();
    },
    [ground, glass, towers],
  );
  const f = MALL_FOOTPRINT;
  return (
    <group>
      <mesh
        material={ground}
        position={[f.x0 - 60, -0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[120, 220]} />
      </mesh>
      {TOWERS.map((tower, index) => {
        const geometry = towers[index];
        return geometry === undefined ? null : (
          <mesh
            key={`${tower.x}:${tower.z}`}
            geometry={geometry}
            material={glass}
            position={[tower.x, tower.h / 2, tower.z]}
          />
        );
      })}
    </group>
  );
}
