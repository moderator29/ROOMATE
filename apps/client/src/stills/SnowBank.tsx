/**
 * A ploughed ridge of snow, lumpy and soft, for the front of a winter
 * still. Worked out from a seed, so every take has the same bank.
 */

import { useEffect, useMemo } from 'react';
import { KERB_SNOW } from '@roomate/content';
import { Color, Float32BufferAttribute, MeshStandardMaterial, PlaneGeometry } from 'three';
import { addSnowGrain } from '../world/winter/snowGrain.ts';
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

/** The kerb banks' own snow (`KerbSnow`), without the dirt the traffic throws at them. */
function cleanSnow(): MeshStandardMaterial {
  const snow = new MeshStandardMaterial({
    color: '#f3f7fd',
    roughness: 0.9,
    emissive: new Color(KERB_SNOW.glow),
  });
  snow.userData.roomateSnow = true;
  snow.onBeforeCompile = (shader) => {
    addSnowGrain(shader);
    /* The street's crystals are sized for a bank across the road; these are at the lens. */
    shader.fragmentShader = shader.fragmentShader.replace(
      'vSnowWorld / 0.018',
      'vSnowWorld / 0.004',
    );
  };
  snow.customProgramCacheKey = () => 'roomate-still-snow';
  return snow;
}

const NONE: readonly (readonly [number, number])[] = [];

/** How far feet pressed the snow down here: a paw's length deep, with a rim pushed up round it. */
function pressed(x: number, z: number, prints: readonly (readonly [number, number])[]): number {
  let down = 0;
  for (const [px, pz] of prints) {
    const far = Math.hypot((x - px) / 0.045, (z - pz) / 0.07);
    if (far < 2)
      down += 0.045 * Math.exp(-(far ** 4)) - 0.012 * Math.exp(-(((far - 1.25) / 0.25) ** 2));
  }
  return down;
}

export function SnowBank({ bank }: { readonly bank: StillBank }): React.JSX.Element {
  const {
    width,
    depth,
    height,
    seed = 1,
    grain: points = 45,
    prints = NONE,
    slope = 0.6,
    round = 1,
  } = bank;
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(
      width,
      depth,
      Math.round(width * points),
      Math.round(depth * points),
    );
    plane.rotateX(-Math.PI / 2);
    const spots = plane.getAttribute('position');
    const heights: number[] = [];
    for (let i = 0; i < spots.count; i += 1) {
      const [x, z] = [spots.getX(i), spots.getZ(i)];
      const across = Math.max(0, 1 - (z / (depth / 2)) ** 2);
      /* Ploughed snow slumps: the end wanders in and out along its depth. */
      const wander = round === 1 ? 0 : 0.09 * (noise(z * 5, 1.7, seed + 5) - 0.5);
      const ends = Math.min(1, Math.max(0, width / 2 - Math.abs(x) + wander) / slope) ** round;
      const swell = 0.62 + 0.38 * noise(x * 0.7, z * 0.7, seed);
      const lumps =
        0.16 * noise(x * 3.1, z * 3.1, seed + 1) +
        0.07 * noise(x * 9, z * 9, seed + 2) +
        0.03 * noise(x * 21, z * 21, seed + 4);
      const grain = 0.004 * noise(x * 60, z * 60, seed + 3);
      heights.push(spots.getX(i));
      heights.push(
        across ** 0.8 * ends * height * (swell + lumps) + grain - 0.01 - pressed(x, z, prints),
      );
      heights.push(spots.getZ(i));
    }
    plane.setAttribute('position', new Float32BufferAttribute(heights, 3));
    plane.computeVertexNormals();
    return plane;
  }, [width, depth, height, seed, points, prints, slope, round]);
  const snow = useMemo(cleanSnow, []);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      snow.dispose();
    },
    [snow],
  );
  return (
    <mesh
      name="still-bank"
      geometry={geometry}
      position={[bank.x, bank.y ?? 0, bank.z]}
      rotation-y={((bank.turn ?? 0) * Math.PI) / 180}
      material={snow}
      castShadow
      receiveShadow
    />
  );
}
