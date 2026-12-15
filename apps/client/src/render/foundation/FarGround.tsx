/**
 * The land past the end of a scene's own ground, out to the horizon. Under
 * the physical sky there is no backdrop to hide the edge of the world, so a
 * district with streets that stop needs ground that does not: one wide disc
 * just below the street, in the colour of distant land, which the height
 * fog then softens into the horizon.
 */

import { useMemo } from 'react';
import { CircleGeometry, MeshStandardMaterial } from 'three';
import { PHYSICAL_SKY } from '@roomate/content';

interface FarGroundProps {
  /** Where the scene's own ground is; the disc sits a little below it. */
  readonly level?: number;
}

export function FarGround({ level = 0 }: FarGroundProps): React.JSX.Element {
  const geometry = useMemo(() => new CircleGeometry(PHYSICAL_SKY.farGroundRadius, 48), []);
  const material = useMemo(
    () => new MeshStandardMaterial({ color: PHYSICAL_SKY.groundAlbedo, roughness: 1 }),
    [],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, level - PHYSICAL_SKY.farGroundDrop, 0]}
      receiveShadow={false}
    />
  );
}
