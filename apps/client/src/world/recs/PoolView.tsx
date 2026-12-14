/**
 * A pool from the kit, drawn whole (W-06): the built parts, the sloped
 * turquoise floor with caustics scrolling over it, the water surface, and a
 * ripple when something enters.
 *
 * One water surface for pools, and by `kind` for a lake or the shore: the
 * same material and the same ripple, a different tint and no basin.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Group,
  type Mesh,
} from 'three';
import { POOL_KIT, type PoolDef } from '@roomate/content';
import { rippleRings } from '@roomate/sim';
import { poolParts } from './build/pool.ts';
import { lightSlotParts } from './build/lights.ts';
import { steady } from './kit/parts.ts';
import { PartsView } from './kit/PartsView.tsx';

let caustics: CanvasTexture | null = null;

/** A web of light, tileable: bright where two cells meet. Drawn once. */
function causticTexture(): CanvasTexture {
  if (caustics !== null) return caustics;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context !== null) {
    const points = Array.from({ length: 14 }, (_, i) => [steady(i, 3) * size, steady(7, i) * size] as const);
    const image = context.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        let first = Infinity;
        let second = Infinity;
        for (const [px, py] of points) {
          /* Wrapped distance, so the web tiles without a seam. */
          const dx = Math.min(Math.abs(x - px), size - Math.abs(x - px));
          const dy = Math.min(Math.abs(y - py), size - Math.abs(y - py));
          const distance = Math.hypot(dx, dy);
          if (distance < first) {
            second = first;
            first = distance;
          } else if (distance < second) second = distance;
        }
        const edge = Math.max(0, 1 - (second - first) / 7);
        const value = Math.round(255 * edge * edge);
        const at = (y * size + x) * 4;
        image.data[at] = value;
        image.data[at + 1] = value;
        image.data[at + 2] = value;
        image.data[at + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }
  caustics = new CanvasTexture(canvas);
  caustics.colorSpace = SRGBColorSpace;
  caustics.wrapS = RepeatWrapping;
  caustics.wrapT = RepeatWrapping;
  return caustics;
}

interface PoolViewProps {
  readonly pool: PoolDef;
  /** 0 by day, 1 after dark. */
  readonly night: number;
  /** Where something entered the water, and when (seconds on the frame clock); null for still water. */
  readonly ripple?: { readonly x: number; readonly z: number; readonly at: number } | null;
  /** Holds the ripple at this many seconds old, for a photograph. */
  readonly rippleHold?: number | null;
}

export function PoolView({ pool, night, ripple = null, rippleHold = null }: PoolViewProps): React.JSX.Element {
  const built = useMemo(() => {
    const kit = poolParts(pool);
    return [...kit.parts, ...lightSlotParts(kit.lights)];
  }, [pool]);

  const surface = pool.level - POOL_KIT.freeboard;
  const long = pool.width >= pool.depth;
  const span = long ? pool.width : pool.depth;
  const slope = Math.atan2(pool.deep - pool.shallow, span);
  const deepSign = pool.deepEnd === 'east' || pool.deepEnd === 'south' ? 1 : -1;
  const floorLength = Math.hypot(span, pool.deep - pool.shallow);
  const midDepth = (pool.shallow + pool.deep) / 2;

  const floorMaterial = useMemo(() => {
    const material = new MeshStandardMaterial({ color: new Color(POOL_KIT.floorShallow).lerp(new Color(POOL_KIT.floorDeep), 0.4), roughness: 0.4 });
    return material;
  }, []);
  const causticA = useMemo(() => causticTexture().clone(), []);
  const causticB = useMemo(() => causticTexture().clone(), []);
  const causticMaterials = useMemo(
    () =>
      [causticA, causticB].map((map, index) => {
        map.needsUpdate = true;
        map.repeat.set((long ? pool.width : pool.depth) / POOL_KIT.causticScale / (index + 1), (long ? pool.depth : pool.width) / POOL_KIT.causticScale / (index + 1));
        return new MeshBasicMaterial({ map, color: '#bff6f2', transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.5 });
      }),
    [causticA, causticB, long, pool.width, pool.depth],
  );
  const waterMaterial = useMemo(
    () => new MeshStandardMaterial({ color: POOL_KIT.waterTint, transparent: true, opacity: POOL_KIT.waterOpacity, roughness: 0.06, metalness: 0.15, side: DoubleSide, depthWrite: false }),
    [],
  );
  const ringMaterials = useMemo(
    () => Array.from({ length: POOL_KIT.rippleRings }, () => new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })),
    [],
  );

  useEffect(() => {
    /* After dark the underwater lights carry the pool: the floor glows and the surface clears. */
    floorMaterial.emissive.set(POOL_KIT.floorShallow);
    floorMaterial.emissiveIntensity = 0.12 + 0.75 * night;
    waterMaterial.opacity = POOL_KIT.waterOpacity - 0.15 * night;
    waterMaterial.emissive.set('#3fd0d0');
    waterMaterial.emissiveIntensity = 0.25 * night;
    for (const material of causticMaterials) material.opacity = 0.5 - 0.15 * night;
  }, [floorMaterial, waterMaterial, causticMaterials, night]);

  useEffect(
    () => () => {
      floorMaterial.dispose();
      waterMaterial.dispose();
      for (const material of [...causticMaterials, ...ringMaterials]) material.dispose();
      causticA.dispose();
      causticB.dispose();
    },
    [floorMaterial, waterMaterial, causticMaterials, ringMaterials, causticA, causticB],
  );

  const rings = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    causticA.offset.set(t * POOL_KIT.causticSpeed, t * POOL_KIT.causticSpeed * 0.6);
    causticB.offset.set(-t * POOL_KIT.causticSpeed * 0.7, t * POOL_KIT.causticSpeed * 0.4);
    const group = rings.current;
    if (group === null) return;
    const age = rippleHold ?? (ripple === null ? -1 : t - ripple.at);
    const live = rippleRings(age);
    group.children.forEach((child, index) => {
      const ring = live[index];
      const material = ringMaterials[index];
      if (material === undefined) return;
      if (ring === undefined) {
        material.opacity = 0;
        return;
      }
      (child as Mesh).scale.setScalar(ring.radius);
      material.opacity = 0.55 * ring.strength;
    });
  });

  const tilt = long ? [0, 0, -deepSign * slope] : [deepSign * slope, 0, 0];
  const size: [number, number] = long ? [floorLength, pool.depth] : [pool.width, floorLength];

  return (
    <group>
      <PartsView parts={built} night={night} />
      <group position={[pool.x, surface - midDepth, pool.z]} rotation={[tilt[0] ?? 0, 0, tilt[2] ?? 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={floorMaterial}>
          <planeGeometry args={size} />
        </mesh>
        {causticMaterials.map((material, index) => (
          <mesh key={index} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02 + index * 0.01, 0]} material={material} renderOrder={1}>
            <planeGeometry args={size} />
          </mesh>
        ))}
      </group>
      <mesh position={[pool.x, surface, pool.z]} rotation={[-Math.PI / 2, 0, 0]} material={waterMaterial} renderOrder={4}>
        <planeGeometry args={[pool.width + (pool.infinityEdge === 'east' || pool.infinityEdge === 'west' ? 0.12 : 0), pool.depth + (pool.infinityEdge === 'north' || pool.infinityEdge === 'south' ? 0.12 : 0)]} />
      </mesh>
      <group ref={rings} position={[ripple?.x ?? pool.x, surface + 0.006, ripple?.z ?? pool.z]} rotation={[-Math.PI / 2, 0, 0]}>
        {ringMaterials.map((material, index) => (
          <mesh key={index} material={material} renderOrder={5}>
            <ringGeometry args={[0.94, 1, 48]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
