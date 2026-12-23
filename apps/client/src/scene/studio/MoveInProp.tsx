/** One of our own models standing in the moving-in set, lit as the set is. */

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Color, Mesh, Vector3, type MeshStandardMaterial, type Object3D } from 'three';
import { setMaterial } from './moveInMaterial.ts';

export interface MoveInPropProps {
  readonly model: string;
  /** Its foot, or for a thing on a wall the middle of its lower edge. */
  readonly at: readonly [number, number, number];
  readonly turn: number;
  /** One of the two sets its size. */
  readonly height?: number;
  readonly width?: number;
}

function dress(source: Object3D): Object3D {
  const copy = source.clone(true);
  copy.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const made = child.material as MeshStandardMaterial;
    child.material = setMaterial({
      surface: made.map === null ? 'plain' : 'mapped',
      colour: new Color(made.color),
      map: made.map,
    });
    child.castShadow = true;
    child.receiveShadow = true;
  });
  return copy;
}

export function MoveInProp({ model, at, turn, height, width }: MoveInPropProps): React.JSX.Element {
  const gltf = useGLTF(`/assets/gallery/${model}/${model}.glb`);
  const placed = useMemo(() => {
    const object = dress(gltf.scene);
    object.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(object);
    const size = bounds.getSize(new Vector3());
    const middle = bounds.getCenter(new Vector3());
    const scale = height !== undefined ? height / size.y : width !== undefined ? width / size.x : 1;
    return {
      object,
      scale,
      offset: [-middle.x, -bounds.min.y, -middle.z] as const,
    };
  }, [gltf.scene, height, width]);
  return (
    <group position={at} rotation={[0, turn, 0]} scale={placed.scale}>
      <primitive object={placed.object} position={placed.offset} />
    </group>
  );
}
