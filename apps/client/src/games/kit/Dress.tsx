/** Furniture for a game's set, from the prop library. */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box3, Mesh, MeshBasicMaterial, Vector3, type Group } from 'three';
import { useAssetGLTF } from '../../perf/gltfLoaders.ts';

export interface DressProps {
  readonly asset: string;
  readonly at: readonly [number, number, number];
  readonly turn?: number;
  /** Metres tall; the model keeps its proportions. */
  readonly tall: number;
}

/** One piece from the prop library, stood on its foot at the height it should be. */
export function Dress({ asset, at, turn = 0, tall }: DressProps): React.JSX.Element {
  const { scene } = useAssetGLTF(`/assets/gallery/${asset}/${asset}.glb`);
  const { copy, scale, foot, centre } = useMemo(() => {
    const own = scene.clone(true);
    own.traverse((child) => {
      if (child instanceof Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const box = new Box3().setFromObject(own);
    const size = box.getSize(new Vector3());
    return {
      copy: own,
      scale: tall / Math.max(size.y, 1e-3),
      foot: box.min.y,
      centre: box.getCenter(new Vector3()),
    };
  }, [scene, tall]);
  return (
    <group position={[at[0], at[1], at[2]]} rotation-y={turn} scale={scale}>
      <primitive object={copy} position={[-centre.x, -foot, -centre.z]} />
    </group>
  );
}

/** A thread of steam off something hot. */
export function Steam({
  at,
}: {
  readonly at: readonly [number, number, number];
}): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current?.children.forEach((child, i) => {
      const k = (clock.elapsedTime * 0.32 + i / 5) % 1;
      child.position.set(Math.sin(k * 5 + i) * 0.035, k * 0.5, 0);
      child.scale.setScalar(0.35 + k * 1.1);
      if (child instanceof Mesh && child.material instanceof MeshBasicMaterial) {
        child.material.opacity = 0.2 * Math.sin(Math.PI * k);
      }
    });
  });
  return (
    <group ref={group} position={[at[0], at[1], at[2]]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshBasicMaterial color="#fff4e2" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
